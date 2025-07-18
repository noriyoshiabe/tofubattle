package admin

import (
	"net/http"

	"tofu/model"
)

type adminHandler struct {
	match *model.Match
}

func Handler(match *model.Match) http.Handler {
	handler := adminHandler{match: match}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /admin/killmyself", handler.Killmyself)
	mux.HandleFunc("GET /admin/stat", handler.Stat)
	mux.HandleFunc("GET /admin/match", handler.Match)
	mux.HandleFunc("GET /admin/rooms", handler.Rooms)
	mux.HandleFunc("GET /admin/rooms/{room_id}", handler.Room)
	mux.HandleFunc("GET /admin/rooms/{room_id}/clients", handler.RoomClients)
	mux.HandleFunc("GET /admin/config", handler.ConfigEdit)
	mux.HandleFunc("POST /admin/config", handler.ConfigUpdate)
	mux.HandleFunc("POST /admin/config/reset", handler.ConfigReset)

	return mux
}
