package ws

import (
	"tofu/middleware/log"
	"tofu/model"
	"tofu/store"
	"tofu/util"
)

func (h *wsHandler) Match(client *model.Client, message *model.Message) bool {
	msg := message.MatchMessage()

	if msg.StageID == "" {
		log.Warn("StageID is not set with match message.", "rawMessage", message.Raw, "client", client)
		return false
	}

	err := h.s.Match.WithLock(func() error {
		client.MatchInfo.StageID = msg.StageID

		var availableRoom *model.Room

		err := h.s.Match.RoomIDsForStageIDByLeastClientCount(msg.StageID, 10, func(roomID string, clientCount int) error {
			if model.MaximumUsersInRoom <= clientCount {
				return store.BreakIteration
			}

			room, err := h.s.Room.FindByID(roomID)
			h.TraceStoreError(err)

			if room.IsAvailable() {
				availableRoom = room
				return store.BreakIteration
			}

			return nil
		})

		h.TraceStoreError(err)

		if availableRoom != nil {
			clientIDs, err := h.s.Room.FindClientIDsByRoomID(availableRoom.ID)
			h.TraceStoreError(err)

			isClientDuplicatedConnection := util.Any(clientIDs, func(clientID string) bool { return clientID == client.ID })
			if isClientDuplicatedConnection {
				return nil
			}

			res := model.MatchResponse(availableRoom.ID)
			h.SendMessage(client, res)
		} else {
			var clientInReception *model.Client

			clientIDInReception, err := h.s.Match.ReceptionClientIDForStageID(msg.StageID)
			h.TraceStoreError(err)

			if clientIDInReception == client.ID {
				// Most likely duplicated connection
				return nil
			}

			if clientIDInReception != "" {
				clientInReception, err = h.s.Client.FindByID(clientIDInReception)
				h.TraceStoreError(err)
			}

			if clientInReception != nil {
				err = h.s.Match.DeleteClientIDFromReception(msg.StageID)
				h.TraceStoreError(err)

				clientInReception.MatchInfo.Waiting = false
				err = h.s.Client.Save(clientInReception)
				h.TraceStoreError(err)

				roomID := util.RandomBase36(12)

				res := model.MatchResponse(roomID)
				err = h.s.Client.PublishMessage(clientInReception.ID, res)
				h.TraceStoreError(err)

				h.SendMessage(client, res)
			} else {
				err = h.s.Match.SetClientIDToReception(msg.StageID, client.ID)
				h.TraceStoreError(err)

				client.MatchInfo.Waiting = true

				res := model.MatchWaitingResponse()
				h.SendMessage(client, res)
			}
		}

		err = h.s.Client.Save(client)
		h.TraceStoreError(err)

		return nil
	})

	h.TraceStoreError(err)

	return true
}
