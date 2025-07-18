package ws

import (
	"golang.org/x/net/websocket"

	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Enter(client *model.Client, message *model.Message) {
	msg := message.EnterMessage()
	client.UpdateUserInfo(msg.UserInfo)

	room, created := model.FindOrCreateRoom(msg.RoomID, msg.StageID, msg.Matching)
	if old := room.FindClient(client.ID); old != nil {
		room.Leave(old)
	}

	if room.Matching && created {
		h.match.WithLock(func() {
			h.match.AddRoomForStage(room.StageID, room)
		})
	}

	if room.IsNoVacancy() {
		res := model.NoVacancyResponse()
		err := websocket.Message.Send(client.Conn, res)
		if err != nil {
			log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "res", res)
		}
		return
	}

	res := model.RoomResponse(room)
	err := websocket.Message.Send(client.Conn, res)
	if err != nil {
		log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "res", res)
	}

	res = model.ConfigInstance().ToMessage()
	err = websocket.Message.Send(client.Conn, res)
	if err != nil {
		log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "res", res)
	}

	room.Enter(client)
}
