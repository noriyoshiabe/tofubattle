package ws

import (
	"golang.org/x/net/websocket"
	"maps"
	"time"

	"tofu/middleware/log"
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
						h.match.RemoveClientFromReception(stageID)

						res := model.MatchResponse(room.ID)
						err := websocket.Message.Send(client.Conn, res)
						if err != nil {
							log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "res", res)
						}
					}
				}
			})
		}

		stageIDs = stageIDs[:0]
		h.match.WithLock(func() {
			for stageID := range maps.Keys(h.match.RoomsByStage) {
				stageIDs = append(stageIDs, stageID)
			}
		})

		for _, stageID := range stageIDs {
			h.match.WithLock(func() {
				for _, room := range h.match.AloneRooms(stageID) {
					for _, client := range room.AllClients() {
						room.Leave(client)

						res := model.MatchFinishResponse()
						err := websocket.Message.Send(client.Conn, res)
						if err != nil {
							log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "res", res)
						}
					}

					h.match.RemoveRoomForStage(stageID, room)
				}
			})
		}
	}
}
