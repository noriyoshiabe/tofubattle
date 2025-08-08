package main

import (
	"net/http"
	"os"

	"tofu/admin"
	"tofu/api"
	"tofu/health"
	"tofu/middleware"
	"tofu/middleware/log"
	"tofu/static"
	"tofu/store"
	"tofu/stun"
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
	mux.Handle("/health/", health.Handler(s))

	srv := middleware.PanicHTTP(mux)
	srv = middleware.Logging(srv)
	srv = middleware.GZip(srv)

	wsSrv := ws.Handler(s)
	wsSrv = middleware.PanicWS(wsSrv)
	wsSrv = middleware.LoggingWS(wsSrv)

	http.Handle("/", srv)
	http.Handle("/ws", wsSrv)

	go stun.ListenAndServe()

	err := http.ListenAndServe(":"+port, nil)
	if err != nil {
		log.Error("http.ListenAndServe() %v", err)
		os.Exit(1)
	}
}
