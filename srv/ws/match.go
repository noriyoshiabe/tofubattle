package ws

import (
	"golang.org/x/net/websocket"

	"github.com/oklog/ulid/v2"

	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Match(client *model.Client, message *model.Message) {
	msg := message.MatchMessage()

	client.UpdateUserInfo(msg.UserInfo)
	client.MatchInfo.StageID = msg.StageID

	h.match.WithLock(func() {
		room := h.match.AvailableRoom(msg.StageID)
		if room != nil {
			res := model.MatchResponse(room.ID)
			err := websocket.Message.Send(client.Conn, res)
			if err != nil {
				log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "res", res)
			}
			return
		}

		clientInReception := h.match.ClientInReception(msg.StageID)
		if clientInReception != nil {
			h.match.RemoveClientFromReception(msg.StageID)

			roomID := ulid.Make().String()

			res := model.MatchResponse(roomID)
			err := websocket.Message.Send(clientInReception.Conn, res)
			if err != nil {
				log.Error("websocket.Message.Send() failed on unicast.", "to", clientInReception.ID, "err", err, "res", res)
			}

			err = websocket.Message.Send(client.Conn, res)
			if err != nil {
				log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "res", res)
			}
		} else {
			h.match.SetClientToReception(msg.StageID, client)

			res := model.MatchWaitingResponse()
			err := websocket.Message.Send(client.Conn, res)
			if err != nil {
				log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "res", res)
			}
		}
	})
}
