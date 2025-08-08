package health

import (
	"net/http"
)

func (h *healthHandler) AreYouOK(w http.ResponseWriter, r *http.Request) {
	isMaintenace, err := h.s.Maintenance.IsMaintenance()

	if err != nil {
		http.Error(w, "I'm in trouble.", http.StatusInternalServerError)
	} else if isMaintenace {
		http.Error(w, "Give me a break sometimes.", http.StatusServiceUnavailable)
	} else {
		http.Error(w, "Yeah. I'm all right.", http.StatusOK)
	}
}
