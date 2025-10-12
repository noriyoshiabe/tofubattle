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

					// Format to 'YYYY-MM-DD HH:MM:SS' since time of local client has milliseconds
					if msg.Client.Connected.Format(time.DateTime) == client.Connected.Format(time.DateTime) {
						log.Debug("Connected timestamp matches to local client. Then dispose.", "localClient", client)

						client.Disconnected = true
						client.Conn.Close()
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
