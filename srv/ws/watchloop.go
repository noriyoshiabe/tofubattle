package ws

import (
	"maps"
	"time"

	"tofu/model"
)

func (h *wsHandler) WatchLoop() {
	for {
		<-time.After(5 * time.Second)

		var stageIDs []string
		h.match.WithLock(func() {
			for stageID := range maps.Keys(h.match.Reception) {
				stageIDs = append(stageIDs, stageID)
			}
		})

		for _, stageID := range stageIDs {
			h.match.WithLock(func() {
				client := h.match.ClientInReception(stageID)

				if client != nil {
					room := h.match.AvailableRoom(stageID)

					if room != nil {
						h.match.RemoveClientFromReception(client)

						res := model.MatchResponse(room.ID)
						h.SendMessage(client, res)
					}
				}
			})
		}

		stageIDs = stageIDs[:0]
		h.match.WithLock(func() {
			for stageID := range maps.Keys(h.match.RoomIDsByStageID) {
				stageIDs = append(stageIDs, stageID)
			}
		})

		for _, stageID := range stageIDs {
			h.match.WithLock(func() {
				for _, room := range h.match.AloneRooms(stageID) {

					clientIDs := room.AllClientIDs()
					clients := model.FindClients(clientIDs)

					for _, client := range clients {
						room.Leave(client)

						res := model.MatchFinishResponse()
						h.SendMessage(client, res)
					}

					h.match.RemoveRoomForStageID(stageID, room)
				}
			})
		}
	}
}
