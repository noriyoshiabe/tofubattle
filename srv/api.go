package main

import (
	"encoding/json"
	"maps"
	"net/http"
	"sort"
)

func apiHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/rooms/{room_id}", apiRoom)
	return mux
}

func apiRoom(w http.ResponseWriter, r *http.Request) {
	var clients []*Client

	room := FindRoom(r.PathValue("room_id"))
	if room != nil {
		clients = room.AllClients()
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
	} else {
		res["stage_id"] = 1
	}
	res["users"] = users

	json, _ := json.Marshal(res)
	w.Write(json)
}
