package admin

import (
	_ "embed"
	"net/http"
	"sync"

	"tofu/middleware"
	"tofu/store"
)

type adminHandler struct {
	middleware.Handler
	s *store.Store

	inBusy bool

	statID string
	stats  []*AdminStat
	mu     sync.Mutex
}

//go:embed template/layout.html
var templateLayout string

func Handler(s *store.Store) http.Handler {
	handler := adminHandler{s: s}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /admin/killmyself", handler.Killmyself)
	mux.HandleFunc("GET /admin/flushdb", handler.FlushDB)
	mux.HandleFunc("GET /admin/stat/vm", handler.StatVM)
	mux.HandleFunc("GET /admin/stat/redis", handler.StatRedis)
	mux.HandleFunc("GET /admin/crash", handler.Crash)
	mux.HandleFunc("GET /admin/busy/start", handler.BusyStart)
	mux.HandleFunc("GET /admin/busy/stop", handler.BusyStop)
	mux.HandleFunc("GET /admin/clients", handler.Clients)
	mux.HandleFunc("GET /admin/match", handler.Match)
	mux.HandleFunc("GET /admin/match/{stage_id}/rooms", handler.MatchRooms)
	mux.HandleFunc("GET /admin/rooms", handler.Rooms)
	mux.HandleFunc("GET /admin/rooms/{room_id}", handler.Room)
	mux.HandleFunc("GET /admin/rooms/{room_id}/clients", handler.RoomClients)
	mux.HandleFunc("GET /admin/config", handler.ConfigEdit)
	mux.HandleFunc("POST /admin/config", handler.ConfigUpdate)
	mux.HandleFunc("POST /admin/config/reset", handler.ConfigReset)

	go handler.Subscribe()

	return middleware.BasicAuth(mux)
}
