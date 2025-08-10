package admin

import (
	"encoding/json"
	"os"
	"time"

	"tofu/middleware/log"
)

func (h *adminHandler) Subscribe() {
	for {
		err := h.s.Admin.SubscribeMessage(func(cmd string, msg string) {
			log.Debug("Receive admin message.", "cmd", cmd, "rawMessage", msg)

			switch cmd {
			case AdminStatRequest:
				stat, err := h.stat(msg)
				if err != nil {
					log.Error("AdminStatRequest: h.stat() failed.", "err", err)
					break
				}

				data, _ := json.Marshal(stat)
				err = h.s.Admin.PublishMessage(AdminStatResponse, string(data))
				h.TraceStoreError(err)

			case AdminStatResponse:
				var stat AdminStat
				err := json.Unmarshal([]byte(msg), &stat)
				if err != nil {
					log.Error("AdminStatResponse: json.Unmarshal() failed.", "err", err)
					break
				}

				h.mu.Lock()
				if h.statID == stat.ID {
					h.stats = append(h.stats, &stat)
				}
				h.mu.Unlock()

			case AdminKillmyself:
				os.Exit(0)
			}
		})

		h.TraceStoreError(err)

		<-time.After(time.Second)
	}
}
