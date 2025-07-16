package ws

import (
	"golang.org/x/net/websocket"

	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Relay(client *model.Client, message *model.Message) {
	if client.Room == nil {
		log.Warn("Invalid relay message before enter room.", "msg", message.Raw, "client", client)
		return
	}

	msg := message.RelayMessage()

	if msg.To != "" {
		if clientTo := client.Room.FindClient(msg.To); clientTo != nil {
			log.Debug("Unicast message.", "to", clientTo.ID, "msg", message.Raw)

			err := websocket.Message.Send(clientTo.Conn, message.Raw)
			if err != nil {
				log.Error("websocket.Message.Send() failed on unicast.", "to", clientTo.ID, "err", err, "msg", message.Raw)
			}
		}
	} else {
		for _, clientTo := range client.Room.OtherClients(client.ID) {
			log.Debug("Broadcast message.", "to", clientTo.ID)

			err := websocket.Message.Send(clientTo.Conn, message.Raw)
			if err != nil {
				log.Error("websocket.Message.Send() failed on broadcast.", "to", clientTo.ID, "err", err, "msg", message.Raw)
			}
		}
	}
}
