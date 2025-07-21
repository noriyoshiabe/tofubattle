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

	msg := message.RelayMessage()

	if client.RoomID != msg.RoomID {
		log.Warn("Invalid relay message for differnt room that client not blongs to.", "msg", message.Raw, "client", client)
		return false
	}

	room, _ := h.s.Room.FindByID(client.RoomID)
	if room == nil {
		log.Warn("Room to relay message does not exist.", "msg", message.Raw, "client", client)
		return false
	}

	_ = h.s.Room.PublishToRelay(room.ID, message.Raw)
	return true
}
