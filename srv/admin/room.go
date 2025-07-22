package admin

import (
	"encoding/json"
	"net/http"
	"strconv"

	"tofu/model"
)

func (h *adminHandler) Rooms(w http.ResponseWriter, r *http.Request) {
	page := 1
	per := 10

	if p := r.URL.Query().Get("page"); p != "" {
		n, err := strconv.Atoi(p)
		if err == nil {
			page = n
		}
	}

	if p := r.URL.Query().Get("per"); p != "" {
		n, err := strconv.Atoi(p)
		if err == nil {
			per = n
		}
	}

	res := make(map[string]interface{})
	var err error

	res["Rooms"], err = h.s.Room.FindByPagination(page, per)
	h.TraceStoreError(err)

	res["RoomCount"], err = h.s.Room.Count()
	h.TraceStoreError(err)

	res["Page"] = page
	res["Per"] = per

	json, _ := json.MarshalIndent(res, "", "  ")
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
