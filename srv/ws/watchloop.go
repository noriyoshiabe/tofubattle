package ws

import (
	"os"
	"strconv"
	"time"

	"tofu/model"
	"tofu/store"
)

var watchInterval = func() time.Duration {
	if os.Getenv("DEBUG_MATCH_REFRESH_INTERVAL_MSEC") != "" {
		i, _ := strconv.Atoi(os.Getenv("DEBUG_MATCH_REFRESH_INTERVAL_MSEC"))
		return time.Duration(i) * time.Millisecond
	} else {
		return 5 * time.Second
	}
}()

func (h *wsHandler) WatchLoop() {
	for {
		<-time.After(watchInterval)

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

				err = h.s.Match.RoomIDsForStageIDByLeastClientCount(stageID, 10, func(roomID string, clientCount int) error {
					if model.MaximumUsersInRoom <= clientCount {
						return store.BreakIteration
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

						return store.BreakIteration
					}

					return nil
				})

				return nil
			})

			h.TraceStoreError(err)
		}

		stageIDs, err = h.s.Match.StageIDsForMatchRoom()
		h.TraceStoreError(err)

		for _, stageID := range stageIDs {
			err := h.s.Match.WithLock(func() error {
				err := h.s.Match.RoomIDsForStageIDByLeastClientCount(stageID, 10, func(roomID string, clientCount int) error {
					if 1 < clientCount {
						return store.BreakIteration
					}

					room, err := h.s.Room.FindByID(roomID)
					h.TraceStoreError(err)

					if room.IsAlone() {
						clients, err := h.s.Room.FindClientsByRoomID(room.ID)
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

						return store.BreakIteration
					}

					return nil
				})

				h.TraceStoreError(err)

				return nil
			})

			h.TraceStoreError(err)
		}
	}
}
