package admin

import (
	"encoding/json"
	"net/http"

	"tofu/model"
)

func (h *adminHandler) Rooms(w http.ResponseWriter, _ *http.Request) {
	rooms := model.AllRooms()
	if rooms == nil {
		rooms = []*model.Room{}
	}
	json, _ := json.MarshalIndent(rooms, "", "  ")
	w.Write(json)
}

func (h *adminHandler) Room(w http.ResponseWriter, r *http.Request) {
	room := model.FindRoom(r.PathValue("room_id"))
	json, _ := json.MarshalIndent(room, "", "  ")
	w.Write(json)
}

func (h *adminHandler) RoomClients(w http.ResponseWriter, r *http.Request) {
	room := model.FindRoom(r.PathValue("room_id"))
	if room == nil {
		json, _ := json.MarshalIndent([]*model.Client{}, "", "  ")
		w.Write(json)
		return
	}

	clients := room.AllClients()
	if clients == nil {
		clients = []*model.Client{}
	}

	json, _ := json.MarshalIndent(clients, "", "  ")
	w.Write(json)
}
