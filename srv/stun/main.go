package main

import (
	"bytes"
	"encoding/binary"
	"fmt"
	"log"
	"net"
	"os"
	"strings"
)

var (
	MessageTypeBindingRequest     = []byte{0x00, 0x01}
	MessageTypeBindingResponse    = []byte{0x01, 0x01}
	MagicCookie                   = []byte{0x21, 0x12, 0xA4, 0x42}
	AttributeTypeXorMappedAddress = []byte{0x00, 0x20}
)

var isDebug = os.Getenv("DEBUG") == "1"

func main() {
	udpAddr := &net.UDPAddr{IP: net.ParseIP("0.0.0.0"), Port: 3478}

	conn, err := net.ListenUDP("udp", udpAddr)
	if err != nil {
		log.Fatalf("net.ListenUDP() err=%v", err)
	}

	buf := make([]byte, 1024)

	for {
		n, addr, err := conn.ReadFromUDP(buf)
		if err != nil {
			log.Fatalf("conn.ReadFromUDP() err=%v", err)
		}

		data := buf[:n]

		if isDebug {
			log.Printf("RX %s %s", addr.String(), toHexString(data))
		}

		if !bytes.Equal(MessageTypeBindingRequest, data[:2]) {
			if isDebug {
				log.Printf("Packet is not binding request. messageType=%02X%02X", data[0], data[1])
			}
			continue
		}

		if 20 > len(data) {
			if isDebug {
				log.Printf("Invalid binding request. len=%v", len(data))
			}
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
		binary.BigEndian.PutUint16(port, uint16(addr.Port))

		res := bytes.Join([][]byte{
			MessageTypeBindingResponse,
			messageLength,
			MagicCookie,
			transactionID,
			AttributeTypeXorMappedAddress,
			attributeLength,
			family,
			xorBytes(port, xorValue),
			xorBytes(ip, xorValue),
		}, nil)

		if isDebug {
			log.Printf("TX %s %s", addr.String(), toHexString(res))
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

func toHexString(bytes []byte) string {
	hexes := make([]string, 0, len(bytes))

	for _, b := range bytes {
		hexes = append(hexes, fmt.Sprintf("%02X", b))
	}

	return strings.Join(hexes, " ")
}
