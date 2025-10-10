package api

import (
	"net/http"

	"tofu/middleware"
	"tofu/store"
)

type apiHandler struct {
	middleware.Handler
	s *store.Store
}

func Handler(s *store.Store) http.Handler {
	handler := apiHandler{s: s}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /api/status", handler.Status)
	mux.HandleFunc("GET /api/config", handler.Config)
	mux.HandleFunc("GET /api/rooms/{room_id}", handler.Room)
	mux.HandleFunc("POST /api/error", handler.Error)
	mux.HandleFunc("POST /api/analytics", handler.Analytics)

	return mux
}
