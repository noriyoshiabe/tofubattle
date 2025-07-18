package ws

import (
	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Relay(client *model.Client, message *model.Message) {
	if client.Room == nil {
		if message.Type != "enter" {
			log.Warn("Invalid relay message before enter room.", "msg", message.Raw, "client", client)
		}
		return
	}

	msg := message.RelayMessage()

	if msg.To != "" {
		if clientTo := client.Room.FindClient(msg.To); clientTo != nil {
			h.SendMessage(clientTo, message.Raw)
		}
	} else {
		for _, clientTo := range client.Room.OtherClients(client.ID) {
			h.SendMessage(clientTo, message.Raw)
		}
	}
}
