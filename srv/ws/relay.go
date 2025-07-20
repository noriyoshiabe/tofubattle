package ws

import (
	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Relay(client *model.Client, message *model.Message) bool {
	if client.RoomID == "" {
		log.Warn("Invalid relay message before enter room.", "msg", message.Raw, "client", client)
		return false
	}

	room := model.FindRoom(client.RoomID)
	if room == nil {
		log.Warn("Room to relay message does not exist.", "msg", message.Raw, "client", client)
		return false
	}

	msg := message.RelayMessage()

	if msg.To != "" {
		if clientTo := model.FindClient(msg.To); clientTo != nil {
			h.SendMessage(clientTo, message.Raw)
		}
	} else {
		clientIDs := room.OtherClientIDs(client.ID)
		clients := model.FindClients(clientIDs)

		for _, clientTo := range clients {
			h.SendMessage(clientTo, message.Raw)
		}
	}

	return true
}
