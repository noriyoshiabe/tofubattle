package admin

import (
	"encoding/json"
	"net/http"

	"tofu/model"
)

func (h *adminHandler) Match(w http.ResponseWriter, _ *http.Request) {
	reception, err := h.s.Match.Reception()
	h.TraceStoreError(err)

	roomsByStageID := make(map[string][]*model.Room)

	stageIDs, err := h.s.Match.StageIDsForMatchRoom()
	h.TraceStoreError(err)

	for _, stageID := range stageIDs {
		roomIDs, err := h.s.Match.RoomIDsForStage(stageID)
		h.TraceStoreError(err)

		roomsByStageID[stageID], err = h.s.Room.FindByIDs(roomIDs)
		h.TraceStoreError(err)
	}

	res := make(map[string]interface{})
	res["Reception"] = reception
	res["RoomsByStageID"] = roomsByStageID

	json, _ := json.MarshalIndent(res, "", "  ")
	w.Write(json)
}
