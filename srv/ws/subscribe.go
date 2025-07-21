package ws

import (
	"time"
)

func (h *wsHandler) Subscribe() {
	for {
		err := h.s.Client.SubscribeMessage(func(clientID string, msg string) {
			client := h.LocalClient(clientID)
			if client != nil {
				h.SendMessage(client, msg)
			}
		})

		h.TraceStoreError(err)

		<-time.After(time.Second)
	}
}
