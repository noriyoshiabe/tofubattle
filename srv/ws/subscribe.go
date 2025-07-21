package ws

import (
	"time"

	"tofu/middleware/log"
)

func (h *wsHandler) Subscribe() {
	for {
		<-time.After(5 * time.Second)

		err := h.s.Client.SubscribeMessage(func(clientID string, msg string) {
			client := h.LocalClient(clientID)
			if client != nil {
				h.SendMessage(client, msg)
			}
		})

		if err != nil {
			log.Error("h.s.Client.SubscribeMessage() failed.", "err", err)
		}
	}
}
