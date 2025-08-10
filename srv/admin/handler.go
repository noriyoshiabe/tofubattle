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

	inBusy   bool
	pressure [][]byte

	statID string
	stats  []*AdminStat
	mu     sync.Mutex
}

//go:embed template/layout.html
var templateLayout string

func Handler(s *store.Store) http.Handler {
	handler := adminHandler{s: s}

	mux := http.NewServeMux()
	mux.HandleFunc("GET /admin/clients", handler.Clients)
	mux.HandleFunc("GET /admin/match", handler.Match)
	mux.HandleFunc("GET /admin/match/{stage_id}/rooms", handler.MatchRooms)
	mux.HandleFunc("GET /admin/rooms", handler.Rooms)
	mux.HandleFunc("GET /admin/rooms/{room_id}", handler.Room)
	mux.HandleFunc("GET /admin/rooms/{room_id}/clients", handler.RoomClients)
	mux.HandleFunc("GET /admin/config", handler.ConfigEdit)
	mux.HandleFunc("POST /admin/config", handler.ConfigUpdate)
	mux.HandleFunc("POST /admin/config/reset", handler.ConfigReset)
	mux.HandleFunc("GET /admin/stat/vm", handler.StatVM)
	mux.HandleFunc("GET /admin/stat/redis", handler.StatRedis)
	mux.HandleFunc("GET /admin/maintenance", handler.Maintenance)
	mux.HandleFunc("POST /admin/maintenance", handler.MaintenanceUpdate)
	mux.HandleFunc("GET /admin/operation/flushdb", handler.OperationFlushDB)
	mux.HandleFunc("GET /admin/operation/killmyself", handler.OperationKillmyself)
	mux.HandleFunc("GET /admin/test/crash", handler.TestCrash)
	mux.HandleFunc("GET /admin/test/busy", handler.TestBusy)
	mux.HandleFunc("GET /admin/test/busy/cancel", handler.TestBusyCancel)
	mux.HandleFunc("GET /admin/test/pressure", handler.TestPressure)
	mux.HandleFunc("GET /admin/test/pressure/cancel", handler.TestPressureCancel)

	go handler.Subscribe()

	return middleware.BasicAuth(mux)
}
