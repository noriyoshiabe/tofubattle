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

				switch message.Type {
				case "dispose_connection":
					log.Debug("Receive dispose_connection message. Dispose.", "client", client)
					client.Disconnected = true
					client.Disposed = true
					client.Conn.Close()
					h.DeleteLocalClient(client)
					return
				case "match_finish":
					client.RoomID = ""
				}

				h.SendMessage(client, msg)
			}
		})

		h.TraceStoreError(err)

		<-time.After(time.Second)
	}
}
