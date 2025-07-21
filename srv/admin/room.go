package admin

import (
	"encoding/json"
	"net/http"

	"tofu/model"
)

func (h *adminHandler) Rooms(w http.ResponseWriter, _ *http.Request) {
	rooms, err := h.s.Room.FindAll()
	h.TraceStoreError(err)

	json, _ := json.MarshalIndent(rooms, "", "  ")
	w.Write(json)
}

func (h *adminHandler) Room(w http.ResponseWriter, r *http.Request) {
	room, err := h.s.Room.FindByID(r.PathValue("room_id"))
	h.TraceStoreError(err)

	json, _ := json.MarshalIndent(room, "", "  ")
	w.Write(json)
}

func (h *adminHandler) RoomClients(w http.ResponseWriter, r *http.Request) {
	room, err := h.s.Room.FindByID(r.PathValue("room_id"))
	h.TraceStoreError(err)

	if room == nil {
		json, _ := json.MarshalIndent([]*model.Client{}, "", "  ")
		w.Write(json)
		return
	}

	clientIDs, err := h.s.Room.FindClientIDsByRoomID(room.ID)
	h.TraceStoreError(err)

	clients, err := h.s.Client.FindByIDs(clientIDs)
	h.TraceStoreError(err)

	json, _ := json.MarshalIndent(clients, "", "  ")
	w.Write(json)
}
