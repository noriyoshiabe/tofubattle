package ws

import (
	"tofu/model"
	"tofu/util"
)

func (h *wsHandler) Match(client *model.Client, message *model.Message) bool {
	msg := message.MatchMessage()

	client.UpdateUserInfo(msg.UserInfo)
	client.MatchInfo.StageID = msg.StageID

	h.match.WithLock(func() {
		room := h.match.AvailableRoom(msg.StageID)
		if room != nil {
			res := model.MatchResponse(room.ID)
			h.SendMessage(client, res)
			return
		}

		clientInReception := h.match.ClientInReception(msg.StageID)
		if clientInReception != nil {
			h.match.RemoveClientFromReception(msg.StageID)

			roomID := util.RandomBase36(12)

			res := model.MatchResponse(roomID)
			h.SendMessage(clientInReception, res)
			h.SendMessage(client, res)
		} else {
			h.match.SetClientToReception(msg.StageID, client)

			res := model.MatchWaitingResponse()
			h.SendMessage(client, res)
		}
	})

	return true
}
