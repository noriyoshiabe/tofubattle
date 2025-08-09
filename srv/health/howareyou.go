package health

import (
	"net/http"
)

func (h *healthHandler) HowAreYou(w http.ResponseWriter, r *http.Request) {
	isMaintenace, err := h.s.Maintenance.IsMaintenance()

	if err != nil {
		http.Error(w, "I'm in trouble.", http.StatusInternalServerError)
	} else if isMaintenace {
		http.Error(w, "Give me a break sometimes.", http.StatusServiceUnavailable)
	} else {
		http.Error(w, "I'm fine, thank you.", http.StatusOK)
	}
}
