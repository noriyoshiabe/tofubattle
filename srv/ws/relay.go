package ws

import (
	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Relay(client *model.Client, message *model.Message) bool {
	if client.RoomID == "" {
		log.Warn("Invalid relay message before enter room.", "rawMessage", message.Raw, "client", client)
		return false
	}

	msg := message.RelayMessage()

	if client.RoomID != msg.RoomID {
		log.Warn("Invalid relay message for differnt room that client not blongs to.", "rawMessage", message.Raw, "client", client)
		return false
	}

	room, err := h.s.Room.FindByID(client.RoomID)
	h.TraceStoreError(err)

	if room == nil {
		log.Warn("Room to relay message does not exist.", "rawMessage", message.Raw, "client", client)
		return false
	}

	if msg.To != "" {
		err = h.s.Client.PublishMessage(msg.To, message.Raw)
		h.TraceStoreError(err)
	} else {
		clientIDs, err := h.s.Room.FindClientIDsByRoomID(room.ID)
		h.TraceStoreError(err)

		for _, clientID := range clientIDs {
			if msg.From != clientID {
				err = h.s.Client.PublishMessage(clientID, message.Raw)
				h.TraceStoreError(err)
			}
		}
	}

	return true
}
