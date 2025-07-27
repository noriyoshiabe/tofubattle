package stun

import (
	"bytes"
	"encoding/binary"
	"encoding/hex"
	"net"
	"os"

	"tofu/middleware/log"
)

var (
	MessageTypeBindingRequest  = []byte{0x00, 0x01}
	MessageTypeBindingResponse = []byte{0x01, 0x01}

	MagicCookie                  = []byte{0x21, 0x12, 0xA4, 0x42}
	MagicCookieSignificant16bits = 0x2112

	AttributeTypeXorMappedAddress = []byte{0x00, 0x20}
)

var isDebug = os.Getenv("DEBUG") == "1"

func ListenAndServe() {
	udpAddr := &net.UDPAddr{
		IP:   net.ParseIP("0.0.0.0"),
		Port: 3478,
	}

	conn, err := net.ListenUDP("udp", udpAddr)
	if err != nil {
		log.Error("net.ListenUDP()", "err", err)
		os.Exit(1)
	}

	buf := make([]byte, 1024)

	for {
		n, addr, err := conn.ReadFromUDP(buf)
		if err != nil {
			log.Error("conn.ReadFromUDP()", "err", err)
			os.Exit(1)
		}

		data := buf[:n]

		if isDebug {
			log.Debug("STUN Request", "from", addr.String(), "data", hex.EncodeToString(data))
		}

		if !bytes.Equal(MessageTypeBindingRequest, data[:2]) {
			log.Debug("Packet is not binding request", "messageType", data[:2])
			continue
		}

		if 20 > len(data) {
			log.Debug("Invalid binding request", "len", len(data))
			continue
		}

		transactionID := data[8:20]

		family := make([]byte, 2)
		isIPV4 := addr.IP.To4() != nil
		ip := addr.IP

		var xorValue []byte

		if isIPV4 {
			family[1] = 1
			ip = addr.IP[12:16]
			xorValue = MagicCookie
		} else {
			family[1] = 2
			xorValue = bytes.Join([][]byte{MagicCookie, transactionID}, nil)
		}

		messageLength := []byte{0, byte(8 + len(ip))}
		attributeLength := []byte{0, byte(4 + len(ip))}

		port := make([]byte, 2)
		binary.BigEndian.PutUint16(port, uint16(addr.Port^MagicCookieSignificant16bits))

		res := bytes.Join([][]byte{
			MessageTypeBindingResponse,
			messageLength,
			MagicCookie,
			transactionID,
			AttributeTypeXorMappedAddress,
			attributeLength,
			family,
			port,
			xorBytes(ip, xorValue),
		}, nil)

		if isDebug {
			log.Debug("STUN Response", "to", addr.String(), "res", hex.EncodeToString(res))
		}

		conn.WriteTo(res, addr)
	}
}

func xorBytes(a, b []byte) []byte {
	result := make([]byte, len(a))

	for i := range a {
		result[i] = a[i] ^ b[i]
	}

	return result
}
