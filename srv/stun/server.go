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
	MessageTypeBindingRequest     = []byte{0x00, 0x01}
	MessageTypeBindingResponse    = []byte{0x01, 0x01}
	MessageLength12               = []byte{0x00, 0x0c}
	MagicCookie                   = []byte{0x21, 0x12, 0xA4, 0x42}
	AttributeTypeXorMappedAddress = []byte{0x00, 0x20}
	AttributeLength8              = []byte{0x00, 0x08}
)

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

		log.Debug("STUN Request", "from", addr.String(), "data", hex.EncodeToString(data))

		if !bytes.Equal(MessageTypeBindingRequest, data[:2]) {
			log.Debug("Packet is not binding request", "messageType", data[:2])
			continue
		}

		if 20 > len(data) {
			log.Debug("Invalid binding request", "len", len(data))
			continue
		}

		transactionID := data[8:20]

		port := make([]byte, 4)
		binary.BigEndian.PutUint32(port, uint32(addr.Port))

		ip := addr.IP[12:16]

		res := bytes.Join([][]byte{
			MessageTypeBindingResponse,
			MessageLength12,
			MagicCookie,
			transactionID,
			AttributeTypeXorMappedAddress,
			AttributeLength8,
			xor(port, MagicCookie),
			xor(ip, MagicCookie),
		}, nil)

		log.Debug("STUN Response", "to", addr.String(), "res", hex.EncodeToString(res))

		conn.WriteTo(res, addr)
	}
}

func xor(a, b []byte) []byte {
	result := make([]byte, len(a))

	for i := range a {
		result[i] = a[i] ^ b[i]
	}

	return result
}
