package admin

import (
	"encoding/json"
	"net/http"

	"tofu/model"
)

func (h *adminHandler) Match(w http.ResponseWriter, _ *http.Request) {
	reception, _ := h.s.Match.Reception()
	roomsByStageID := make(map[string][]*model.Room)

	for stageID := range reception {
		roomIDs, _ := h.s.Match.RoomIDsForStage(stageID)
		roomsByStageID[stageID], _ = h.s.Room.FindByIDs(roomIDs)
	}

	res := make(map[string]interface{})
	res["Reception"] = reception
	res["RoomsByStageID"] = roomsByStageID

	json, _ := json.MarshalIndent(res, "", "  ")
	w.Write(json)
}
