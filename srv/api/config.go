package api

import (
	"encoding/json"
	"net/http"

	"tofu/model"
)

func (h *apiHandler) Config(w http.ResponseWriter, r *http.Request) {
	res := make(map[string]interface{})
	res["config"] = model.ConfigInstance()
	json, _ := json.Marshal(res)
	w.Write(json)
}
