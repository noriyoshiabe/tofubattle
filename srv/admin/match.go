package admin

import (
	"encoding/json"
	"net/http"
)

func (h *adminHandler) Match(w http.ResponseWriter, _ *http.Request) {
	h.match.WithLock(func() {
		json, _ := json.MarshalIndent(h.match, "", "  ")
		w.Write(json)
	})
}
