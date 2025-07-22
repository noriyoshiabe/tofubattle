package admin

import (
	"encoding/json"
	"net/http"
	"strconv"
)

func (h *adminHandler) Clients(w http.ResponseWriter, r *http.Request) {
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

	res["Clients"], err = h.s.Client.FindByPagination(page, per)
	h.TraceStoreError(err)

	res["ClientCount"], err = h.s.Client.Count()
	h.TraceStoreError(err)

	res["Page"] = page
	res["Per"] = per

	json, _ := json.MarshalIndent(res, "", "  ")
	w.Write(json)
}
