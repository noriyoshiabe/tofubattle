package ws

import (
	"tofu/middleware/log"
	"tofu/model"
	"tofu/util"
)

func (h *wsHandler) Enter(client *model.Client, message *model.Message) bool {
	msg := message.EnterMessage()

	if msg.RoomID == "" {
		log.Warn("RoomID is not set with enter message.", "rawMessage", message.Raw, "client", client)
		return false
	}

	if 26 < len(msg.RoomID) {
		log.Warn("RoomID exceeds the maximum number of characters.", "rawMessage", message.Raw, "client", client)
		h.SendMessage(client, model.ForbiddenResponse())
		return false
	}

	room, err := h.s.Room.FindByID(msg.RoomID)
	h.TraceStoreError(err)

	if room == nil {
		room = model.NewRoom(msg.RoomID, msg.StageID, msg.Matching)
		err := h.s.Room.Save(room)
		h.TraceStoreError(err)
	}

	if client.RoomID != "" && client.RoomID != room.ID {
		anotherRoom, err := h.s.Room.FindByID(client.RoomID)
		h.TraceStoreError(err)

		if anotherRoom != nil {
			err = h.s.Room.DeleteClientIDForRoom(anotherRoom, client.ID)
			h.TraceStoreError(err)
		}
	}

	if room.Matching != msg.Matching {
		log.Warn("Mathing flag mismatch from existing room on enter message.", "rawMessage", message.Raw, "client", client)
		h.SendMessage(client, model.ForbiddenResponse())
		return false
	}

	if room.IsNoVacancy() {
		res := model.NoVacancyResponse()
		h.SendMessage(client, res)
		return false
	}

	if room.Matching {
		err = h.s.Match.WithLock(func() error {
			err := h.s.Room.AddClientIDForRoom(room, client.ID)
			h.TraceStoreError(err)

			client.RoomID = room.ID
			err = h.s.Client.Save(client)
			h.TraceStoreError(err)

			err = h.s.Match.UpsertRoomIDForStageID(room.StageID, room)
			h.TraceStoreError(err)

			return nil
		})

		h.TraceStoreError(err)
	} else {
		err := h.s.Room.AddClientIDForRoom(room, client.ID)
		h.TraceStoreError(err)

		client.RoomID = room.ID
		err = h.s.Client.Save(client)
		h.TraceStoreError(err)
	}

	roomClients, err := h.s.Room.FindClientsByRoomID(room.ID)
	h.TraceStoreError(err)

	roomClients = util.Filter(roomClients, func(c *model.Client) bool { return c.ID != client.ID })

	res := model.RoomResponse(room, roomClients)
	h.SendMessage(client, res)

	log.Debug("Client enter room.", "client", client, "room", room)
	h.SessionLog(SessionEventEnter, client, room)

	return true
}
