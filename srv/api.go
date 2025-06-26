package main

import (
	"encoding/json"
	"maps"
	"net/http"
	"sort"
	"strconv"
)

func apiHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/api/rooms/{room_id}/users", apiRoomUsers)
	mux.HandleFunc("/api/rooms/{room_id}/stage_id", apiRoomStageID)
	return mux
}

func apiRoomUsers(w http.ResponseWriter, r *http.Request) {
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

	json, _ := json.Marshal(users)
	w.Write(json)
}

func apiRoomStageID(w http.ResponseWriter, r *http.Request) {
	room := FindRoom(r.PathValue("room_id"))
	if room != nil {
		w.Write([]byte(strconv.Itoa(room.StageID)))
	}
}
