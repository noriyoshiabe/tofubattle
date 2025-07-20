package api

import (
	"encoding/json"
	"maps"
	"net/http"
	"sort"

	"tofu/model"
)

func (h *apiHandler) Room(w http.ResponseWriter, r *http.Request) {
	var clients []*model.Client

	room := model.FindRoom(r.PathValue("room_id"))
	if room != nil {
		clientIDs := room.AllClientIDs()
		clients = model.FindClients(clientIDs)
	}

	users := make([]map[string]interface{}, 0, len(clients))
	for _, client := range clients {
		user := make(map[string]interface{})
		maps.Copy(user, client.UserInfo)
		user["id"] = client.ID
		users = append(users, user)
	}

	sort.SliceStable(users, func(i, j int) bool {
		return users[i]["id"].(string) < users[j]["id"].(string)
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
	res["users"] = users

	json, _ := json.Marshal(res)
	w.Write(json)
}
