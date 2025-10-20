package main

import (
	"net/http"
	"os"

	"tofu/admin"
	"tofu/api"
	"tofu/middleware"
	"tofu/middleware/log"
	"tofu/static"
	"tofu/store"
	"tofu/ws"
)

func main() {
	var port = os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	s := store.NewStore()

	mux := http.NewServeMux()

	if os.Getenv("STATIC_FILE_SERVE") == "1" {
		mux.Handle("/", static.Handler())
	}

	mux.Handle("/api/", api.Handler(s))
	mux.Handle("/admin/", admin.Handler(s))

	srv := middleware.PanicHTTP(mux)
	srv = middleware.CORS(srv)
	srv = middleware.Logging(srv)
	srv = middleware.GZip(srv)

	wsSrv, wsStat := ws.Handler(s)
	wsSrv = middleware.PanicWS(wsSrv)
	wsSrv = middleware.LoggingWS(wsSrv)

	http.Handle("/", srv)
	http.Handle("/ws", wsSrv)
	http.Handle("/ws_stat", wsStat)

	err := http.ListenAndServe(":"+port, nil)
	if err != nil {
		log.Error("http.ListenAndServe() %v", err)
		os.Exit(1)
	}
}
