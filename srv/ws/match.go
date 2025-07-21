package ws

import (
	"tofu/model"
	"tofu/util"
)

func (h *wsHandler) Match(client *model.Client, message *model.Message) bool {
	msg := message.MatchMessage()

	client.MatchInfo.StageID = msg.StageID

	h.s.Match.WithLock(func() {
		var availableRoom *model.Room

		_ = h.s.Match.RoomIDsForStageIDByLeastClientCount(msg.StageID, 10, func(roomID string, clientCount int) (bool, error) {
			if model.MaximumUsersInRoom <= clientCount {
				return false, nil
			}

			room, _ := h.s.Room.FindByID(roomID)
			if room.IsAvailable() {
				availableRoom = room
				return false, nil
			}

			return true, nil
		})

		if availableRoom != nil {
			res := model.MatchResponse(availableRoom.ID)
			h.SendMessage(client, res)
			return
		}

		clientIDInReception, _ := h.s.Match.ReceptionClientIDForStageID(msg.StageID)
		clientInReception, _ := h.s.Client.FindByID(clientIDInReception)
		if clientInReception != nil {
			_ = h.s.Match.DeleteClientIDFromReception(msg.StageID, clientInReception.ID)

			clientInReception.MatchInfo.Waiting = false
			_ = h.s.Client.Save(clientInReception)

			roomID := util.RandomBase36(12)

			res := model.MatchResponse(roomID)
			_ = h.s.Client.PublishToUnicast(client.ID, res)
			h.SendMessage(client, res)
		} else {
			_ = h.s.Match.SetClientIDToReception(msg.StageID, client.ID)
			client.MatchInfo.Waiting = true

			res := model.MatchWaitingResponse()
			h.SendMessage(client, res)
		}
	})

	_ = h.s.Client.Save(client)

	return true
}
