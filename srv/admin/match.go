package admin

import (
	"encoding/json"
	"net/http"
)

func (h *adminHandler) Match(w http.ResponseWriter, _ *http.Request) {
	h.match.WithLock(func() {
		res := make(map[string]interface{})

		res["Reception"] = h.match.Reception
		res["RoomsByStageID"] = h.match.RoomsByStageID()

		json, _ := json.MarshalIndent(res, "", "  ")
		w.Write(json)
	})
}
