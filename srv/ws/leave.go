package ws

import (
	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Leave(client *model.Client, message *model.Message) bool {
	return h.leave(client)
}

func (h *wsHandler) leave(client *model.Client) bool {
	if client.RoomID == "" {
		return false
	}

	room := model.FindRoom(client.RoomID)
	if room == nil {
		log.Warn("Room to leave does not exist.", "client", client)
		return false
	}

	room.Leave(client)

	if room.Matching && room.ClientCount == 0 {
		h.match.WithLock(func() {
			h.match.RemoveRoomForStageID(room.StageID, room)
		})
	}

	return true
}
