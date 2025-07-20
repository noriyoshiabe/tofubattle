package ws

import (
	"tofu/model"
)

func (h *wsHandler) Enter(client *model.Client, message *model.Message) bool {
	msg := message.EnterMessage()
	client.UpdateUserInfo(msg.UserInfo)

	room, created := model.FindOrCreateRoom(msg.RoomID, msg.StageID, msg.Matching)
	if old := room.FindClient(client.ID); old != nil {
		room.Leave(old)
	}

	if room.Matching != msg.Matching {
		res := model.ForbiddenResponse()
		h.SendMessage(client, res)
		return false
	}

	if room.Matching && created {
		h.match.WithLock(func() {
			h.match.AddRoomForStage(room.StageID, room)
		})
	}

	if room.IsNoVacancy() {
		res := model.NoVacancyResponse()
		h.SendMessage(client, res)
		return false
	}

	res := model.RoomResponse(room)
	h.SendMessage(client, res)

	res = model.ConfigInstance().ToMessage()
	h.SendMessage(client, res)

	room.Enter(client)
	return true
}
