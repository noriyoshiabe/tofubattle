package ws

import (
	"time"

	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Subscribe() {
	for {
		err := h.s.Client.SubscribeMessage(func(clientID string, rawMessage string) {
			client := h.LocalClient(clientID)
			if client != nil {
				message, err := model.ParseMessage(rawMessage)
				if err != nil {
					log.Warn("model.ParseMessage() failed in subscribe channel and push to client.", "err", err, "client", client)
					return
				}

				switch message.Type {
				case "dispose":
					log.Debug("Receive dispose message.", "rawMessage", rawMessage)

					msg := message.DisposeMessage()
					if msg.Client.Connected.Equal(client.Connected) {
						log.Debug("Connected timestamp matches to local client. Then dispose.", "localClient", client)

						client.Disconnected = true
						client.Conn.Close()
						h.OnDisconnected(client)
						h.DeleteLocalClient(client)
					}

					return
				case "match_finish":
					client.RoomID = ""
				}

				h.SendMessage(client, rawMessage)
			}
		})

		h.TraceStoreError(err)

		<-time.After(time.Second)
	}
}
