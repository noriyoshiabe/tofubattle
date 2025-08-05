package api

import (
	"encoding/json"
	"net/http"
)

func (h *apiHandler) Config(w http.ResponseWriter, r *http.Request) {
	res := make(map[string]interface{})

	config, err := h.s.Config.LoadOrNew()
	h.TraceStoreError(err)

	res["config"] = config
	json, _ := json.Marshal(res)

	w.Write(json)
}
