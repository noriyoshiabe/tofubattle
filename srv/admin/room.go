package admin

import (
	"encoding/json"
	"net/http"

	"tofu/model"
)

func (h *adminHandler) Rooms(w http.ResponseWriter, _ *http.Request) {
	rooms, _ := h.s.Room.FindAll()
	json, _ := json.MarshalIndent(rooms, "", "  ")
	w.Write(json)
}

func (h *adminHandler) Room(w http.ResponseWriter, r *http.Request) {
	room, _ := h.s.Room.FindByID(r.PathValue("room_id"))
	json, _ := json.MarshalIndent(room, "", "  ")
	w.Write(json)
}

func (h *adminHandler) RoomClients(w http.ResponseWriter, r *http.Request) {
	room, _ := h.s.Room.FindByID(r.PathValue("room_id"))
	if room == nil {
		json, _ := json.MarshalIndent([]*model.Client{}, "", "  ")
		w.Write(json)
		return
	}

	clientIDs, _ := h.s.Room.FindClientIDsByRoomID(room.ID)
	clients, _ := h.s.Client.FindByIDs(clientIDs)

	json, _ := json.MarshalIndent(clients, "", "  ")
	w.Write(json)
}
