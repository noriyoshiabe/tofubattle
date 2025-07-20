package ws

import (
	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Leave(client *model.Client, message *model.Message) bool {
	room := model.FindRoom(client.RoomID)
	if room == nil {
		log.Warn("Room to leave does not exist.", "msg", message.Raw, "client", client)
		return false
	}

	room.Leave(client)

	if room.Matching && room.ClientCount == 0 {
		h.match.WithLock(func() {
			h.match.RemoveRoomForStage(room.StageID, room)
		})
	}

	return true
}
