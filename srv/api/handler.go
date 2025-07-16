package api

import (
	"net/http"
)

type apiHandler struct{}

func Handler() http.Handler {
	handler := apiHandler{}

	mux := http.NewServeMux()
	mux.HandleFunc("/api/rooms/{room_id}", handler.Room)

	return mux
}
