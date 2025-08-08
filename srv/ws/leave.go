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

	room, err := h.s.Room.FindByID(client.RoomID)
	h.TraceStoreError(err)

	if room == nil {
		log.Warn("Room to leave does not exist.", "client", client)
		return false
	}

	if client.RoomID == room.ID {
		if room.Matching {
			err = h.s.Match.WithLock(func() error {
				err := h.s.Room.DeleteClientIDForRoom(room, client.ID)
				h.TraceStoreError(err)

				client.RoomID = ""
				err = h.s.Client.Save(client)
				h.TraceStoreError(err)

				if room.ClientCount == 0 {
					err = h.s.Match.DeleteRoomIDForStageID(room.StageID, room.ID)
					h.TraceStoreError(err)
				} else {
					err = h.s.Match.UpsertRoomIDForStageID(room.StageID, room)
					h.TraceStoreError(err)
				}

				return nil
			})

			h.TraceStoreError(err)
		} else {
			err = h.s.Room.DeleteClientIDForRoom(room, client.ID)
			h.TraceStoreError(err)

			client.RoomID = ""
			err = h.s.Client.Save(client)
			h.TraceStoreError(err)
		}
	}

	log.Debug("Client left room.", "client", client, "room", room)
	h.SessionLog(SessionEventLeave, client, room)

	return true
}
