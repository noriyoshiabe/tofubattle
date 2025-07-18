package ws

import (
	"tofu/model"
)

func (h *wsHandler) AfterLeave(room *model.Room) {
	if room.Matching && room.ClientCount == 0 {
		h.match.WithLock(func() {
			h.match.RemoveRoomForStage(room.StageID, room)
		})
	}
}
