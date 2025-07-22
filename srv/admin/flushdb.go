package admin

import (
	"fmt"
	"net/http"
)

func (h *adminHandler) FlushDB(w http.ResponseWriter, req *http.Request) {
	status, err := h.s.FlushDB()
	h.TraceStoreError(err)
	fmt.Fprintf(w, status)
}
