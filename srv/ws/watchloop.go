package ws

import (
	"time"

	"tofu/model"
)

func (h *wsHandler) WatchLoop() {
	for {
		<-time.After(5 * time.Second)

		stageIDs, err := h.s.Match.ReceptionStageIDs()
		h.TraceStoreError(err)

		for _, stageID := range stageIDs {
			err := h.s.Match.WithLock(func() error {
				clientID, err := h.s.Match.ReceptionClientIDForStageID(stageID)
				h.TraceStoreError(err)

				if clientID == "" {
					return nil
				}

				client, err := h.s.Client.FindByID(clientID)
				h.TraceStoreError(err)

				err = h.s.Match.RoomIDsForStageIDByLeastClientCount(stageID, 10, func(roomID string, clientCount int) (bool, error) {
					if model.MaximumUsersInRoom <= clientCount {
						return true, nil
					}

					room, err := h.s.Room.FindByID(roomID)
					h.TraceStoreError(err)

					if room.IsAvailable() {
						err = h.s.Match.DeleteClientIDFromReception(stageID)
						h.TraceStoreError(err)

						client.MatchInfo.Waiting = false
						err = h.s.Client.Save(client)
						h.TraceStoreError(err)

						res := model.MatchResponse(room.ID)
						err = h.s.Client.PublishMessage(client.ID, res)
						h.TraceStoreError(err)

						return true, nil
					}

					return false, nil
				})

				return nil
			})

			h.TraceStoreError(err)
		}

		stageIDs, err = h.s.Match.StageIDsForMatchRoom()
		h.TraceStoreError(err)

		for _, stageID := range stageIDs {
			err := h.s.Match.WithLock(func() error {
				err := h.s.Match.RoomIDsForStageIDByLeastClientCount(stageID, 10, func(roomID string, clientCount int) (bool, error) {
					if 1 < clientCount {
						return true, nil
					}

					room, err := h.s.Room.FindByID(roomID)
					h.TraceStoreError(err)

					if room.IsAlone() {
						clientIDs, err := h.s.Room.FindClientIDsByRoomID(room.ID)
						h.TraceStoreError(err)

						clients, err := h.s.Client.FindByIDs(clientIDs)
						h.TraceStoreError(err)

						for _, client := range clients {
							err = h.s.Room.DeleteClientIDForRoom(room, client.ID)
							h.TraceStoreError(err)

							err = h.s.Match.DeleteRoomIDForStageID(room.StageID, room.ID)
							h.TraceStoreError(err)

							client.RoomID = ""
							err = h.s.Client.Save(client)
							h.TraceStoreError(err)

							res := model.MatchFinishResponse()
							err = h.s.Client.PublishMessage(client.ID, res)
							h.TraceStoreError(err)
						}

						return true, nil
					}

					return false, nil
				})

				h.TraceStoreError(err)

				return nil
			})

			h.TraceStoreError(err)
		}
	}
}
