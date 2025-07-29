package ws

import (
	"time"

	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Subscribe() {
	for {
		err := h.s.Client.SubscribeMessage(func(clientID string, msg string) {
			client := h.LocalClient(clientID)
			if client != nil {
				message, err := model.ParseMessage(msg)
				if err != nil {
					log.Warn("model.ParseMessage() failed in subscribe channel and push to client.", "err", err, "client", client)
					return
				}

				if message.Type == "match_finish" {
					client.RoomID = ""
				}

				h.SendMessage(client, msg)
			}
		})

		h.TraceStoreError(err)

		<-time.After(time.Second)
	}
}
