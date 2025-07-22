package admin

import (
	"encoding/json"
	"net/http"
	"strconv"
)

func (h *adminHandler) Match(w http.ResponseWriter, _ *http.Request) {
	reception, err := h.s.Match.Reception()
	h.TraceStoreError(err)

	roomsByStageID := make(map[string]interface{})

	stageIDs, err := h.s.Match.StageIDsForMatchRoom()
	h.TraceStoreError(err)

	for _, stageID := range stageIDs {
		roomsInfo := make(map[string]interface{})

		roomIDs, err := h.s.Match.RoomIDsForStageByPagination(stageID, 1, 10)
		h.TraceStoreError(err)

		roomsInfo["Rooms"], err = h.s.Room.FindByIDs(roomIDs)
		h.TraceStoreError(err)

		roomsInfo["RoomCount"], err = h.s.Match.RoomCountForStage(stageID)
		h.TraceStoreError(err)

		roomsByStageID[stageID] = roomsInfo
	}

	res := make(map[string]interface{})
	res["Reception"] = reception
	res["RoomsByStageID"] = roomsByStageID

	json, _ := json.MarshalIndent(res, "", "  ")
	w.Write(json)
}

func (h *adminHandler) MatchRooms(w http.ResponseWriter, r *http.Request) {
	stageID := r.PathValue("stage_id")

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

	roomIDs, err := h.s.Match.RoomIDsForStageByPagination(stageID, page, per)
	h.TraceStoreError(err)

	res["Rooms"], err = h.s.Room.FindByIDs(roomIDs)
	h.TraceStoreError(err)

	res["RoomCount"], err = h.s.Match.RoomCountForStage(stageID)
	h.TraceStoreError(err)

	res["Page"] = page
	res["Per"] = per

	json, _ := json.MarshalIndent(res, "", "  ")
	w.Write(json)
}
