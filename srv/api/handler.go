package api

import (
	"net/http"

	"tofu/store"
)

type apiHandler struct {
	s *store.Store
}

func Handler(s *store.Store) http.Handler {
	handler := apiHandler{s: s}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/config", handler.Config)
	mux.HandleFunc("/api/rooms/{room_id}", handler.Room)

	return mux
}
