package health

import (
	"net/http"
)

func (h *healthHandler) HowAreYou(w http.ResponseWriter, r *http.Request) {
	w.Write([]byte("I'm fine, thank you."))
}
