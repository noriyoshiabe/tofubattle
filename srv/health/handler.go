package health

import (
	"net/http"

	"tofu/middleware"
	"tofu/store"
)

type healthHandler struct {
	middleware.Handler
	s *store.Store
}

func Handler(s *store.Store) http.Handler {
	handler := healthHandler{s: s}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /health/how_are_you", handler.HowAreYou)

	return mux
}
