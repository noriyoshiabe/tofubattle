package api

import (
	"bufio"
	"encoding/json"
	"net"
	"net/http"
	"os"

	"tofu/middleware/log"
)

var bindingRequestPacket = []byte{0x00, 0x01, 0x00, 0x00, 0x21, 0x12, 0xa4, 0x42, 0x00, 0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x10, 0x11}

func (h *apiHandler) Status(w http.ResponseWriter, r *http.Request) {
	_, err := h.s.Ping()
	h.TraceStoreError(err)

	appOK := true
	redisOK := err == nil
	stunOK := h.checkSTUNAlive()

	res := map[string]string{
		"app":   h.statusString(appOK),
		"redis": h.statusString(redisOK),
		"stun":  h.statusString(stunOK),
	}

	json, _ := json.Marshal(res)

	w.Write(json)
}

func (h *apiHandler) checkSTUNAlive() bool {
	res := make([]byte, 64)

	conn, err := net.Dial("udp", os.Getenv("STUN_HOST")+":3478")
	if err != nil {
		log.Error("net.Dial() to STUN server failed.", "err", err)
		return false
	}
	defer conn.Close()

	conn.Write(bindingRequestPacket)

	_, err = bufio.NewReader(conn).Read(res)
	if err != nil {
		log.Error("bufio.NewReader().Read() from STUN server failed.", "err", err)
		return false
	}

	return true
}

func (h *apiHandler) statusString(ok bool) string {
	if ok {
		return "OK"
	} else {
		return "NG"
	}
}
