package ws

import (
	"time"

	"tofu/model"
)

func (h *wsHandler) WatchLoop() {
	for {
		<-time.After(5 * time.Second)

		stageIDs, _ := h.s.Match.ReceptionStageIDs()

		for _, stageID := range stageIDs {
			h.s.Match.WithLock(func() {
				clientID, _ := h.s.Match.ReceptionClientIDForStageID(stageID)
				if clientID == "" {
					return
				}

				client, _ := h.s.Client.FindByID(clientID)

				_ = h.s.Match.RoomIDsForStageIDByLeastClientCount(stageID, 10, func(roomID string, clientCount int) (bool, error) {
					if model.MaximumUsersInRoom <= clientCount {
						return false, nil
					}

					room, _ := h.s.Room.FindByID(roomID)
					if room.IsAvailable() {
						_ = h.s.Match.DeleteClientIDFromReception(stageID, client.ID)

						client.MatchInfo.Waiting = false
						_ = h.s.Client.Save(client)

						res := model.MatchResponse(room.ID)
						_ = h.s.Client.PublishToUnicast(client.ID, res)
						return false, nil
					}

					return true, nil
				})
			})
		}

		for _, stageID := range stageIDs {
			h.s.Match.WithLock(func() {
				_ = h.s.Match.RoomIDsForStageIDByLeastClientCount(stageID, 10, func(roomID string, clientCount int) (bool, error) {
					if 1 < clientCount {
						return false, nil
					}

					room, _ := h.s.Room.FindByID(roomID)
					if room.IsAlone() {
						clientIDs, _ := h.s.Room.FindClientIDsByRoomID(room.ID)
						clients, _ := h.s.Client.FindByIDs(clientIDs)

						for _, client := range clients {
							_ = h.s.Room.DeleteClientIDForRoomID(room.ID, client.ID)
							_ = h.s.Match.DeleteRoomIDForStageID(room.StageID, room.ID)

							client.RoomID = ""
							_ = h.s.Client.Save(client)

							res := model.MatchFinishResponse()
							_ = h.s.Client.PublishToUnicast(client.ID, res)
						}

						return false, nil
					}

					return true, nil
				})
			})
		}
	}
}
