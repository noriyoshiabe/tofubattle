package api

import (
	"encoding/json"
	"net/http"
	"sort"

	"tofu/model"
	"tofu/util"
)

func (h *apiHandler) Room(w http.ResponseWriter, r *http.Request) {
	roomID := r.PathValue("room_id")

	var clients []*model.Client

	room, _ := h.s.Room.FindByID(roomID)
	if room != nil {
		clients, _ = h.s.Room.FindClientsByRoomID(roomID)
	}

	resClients := util.Map(clients, func(client *model.Client) map[string]interface{} {
		return model.RoomResponseClient(client)
	})

	sort.SliceStable(resClients, func(i, j int) bool {
		return resClients[i]["id"].(string) < resClients[j]["id"].(string)
	})

	res := make(map[string]interface{})

	res["id"] = r.PathValue("room_id")

	if room != nil {
		res["stage_id"] = room.StageID
		res["no_vacancy"] = room.IsNoVacancy()
		res["forbidden"] = room.Matching
	} else {
		res["stage_id"] = nil
		res["no_vacancy"] = false
		res["forbidden"] = false
	}

	res["clients"] = resClients

	json, _ := json.Marshal(res)
	w.Write(json)
}
