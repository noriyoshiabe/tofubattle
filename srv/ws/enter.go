package ws

import (
	"tofu/model"
)

func (h *wsHandler) Enter(client *model.Client, message *model.Message) bool {
	msg := message.EnterMessage()

	created := false

	room, _ := h.s.Room.FindByID(msg.RoomID)
	if room == nil {
		room = model.NewRoom(msg.RoomID, msg.StageID, msg.Matching)
		_ = h.s.Room.Save(room)
		created = true
	}

	if client.RoomID != room.ID {
		_ = h.s.Room.DeleteClientIDForRoomID(client.RoomID, client.ID)
	}

	if room.Matching != msg.Matching {
		res := model.ForbiddenResponse()
		h.SendMessage(client, res)
		return false
	}

	if room.Matching && created {
		h.s.Match.WithLock(func() {
			_ = h.s.Match.AddRoomIDForStageID(room.StageID, room.ID)
		})
	}

	if room.IsNoVacancy() {
		res := model.NoVacancyResponse()
		h.SendMessage(client, res)
		return false
	}

	clientIDs, _ := h.s.Room.FindClientIDsByRoomID(room.ID)

	_ = h.s.Room.AddClientIDForRoom(room, client.ID)

	client.RoomID = room.ID
	_ = h.s.Client.Save(client)

	if room.Matching {
		h.s.Match.WithLock(func() {
			_ = h.s.Match.UpdateMatchingRoomClientCount(room)
		})
	}

	res := model.RoomResponse(room, clientIDs)
	h.SendMessage(client, res)

	res = model.ConfigInstance().ToMessage()
	h.SendMessage(client, res)

	return true
}
