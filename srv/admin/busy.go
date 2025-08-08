package admin

import (
	"net/http"
)

func (h *adminHandler) BusyStart(w http.ResponseWriter, r *http.Request) {
	h.inBusy = true
	go func() {
		for h.inBusy {
		}
	}()
}

func (h *adminHandler) BusyStop(w http.ResponseWriter, r *http.Request) {
	h.inBusy = false
}
