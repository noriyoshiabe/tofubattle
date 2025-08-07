package admin

import (
	"net/http"
)

func (h *adminHandler) Crash(w http.ResponseWriter, r *http.Request) {
	panic("Oops!!")
}
