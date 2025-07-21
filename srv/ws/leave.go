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

	room, _ := h.s.Room.FindByID(client.RoomID)
	if room == nil {
		log.Warn("Room to leave does not exist.", "client", client)
		return false
	}

	if client.RoomID == room.ID {
		_ = h.s.Room.DeleteClientIDForRoomID(room.ID, client.ID)
		client.RoomID = ""
		_ = h.s.Client.Save(client)

		if room.Matching {
			h.s.Match.WithLock(func() {
				_ = h.s.Match.UpdateMatchingRoomClientCount(room)
			})
		}
	}

	if room.Matching && room.ClientCount == 0 {
		h.s.Match.WithLock(func() {
			h.s.Match.DeleteRoomIDForStageID(room.StageID, room.ID)
		})
	}

	return true
}
