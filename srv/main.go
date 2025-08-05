package main

import (
	"net/http"
	"os"

	"tofu/admin"
	"tofu/api"
	"tofu/middleware"
	"tofu/middleware/log"
	"tofu/model"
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

	err := model.LoadConfig()
	if err != nil {
		log.Warn("model.LoadConfig() failed.", "err", err)
	}

	s := store.NewStore()

	mux := http.NewServeMux()

	if os.Getenv("STATIC_FILE_SERVE") == "1" {
		mux.Handle("/", static.Handler())
	}

	mux.Handle("/api/", api.Handler(s))
	mux.Handle("/admin/", admin.Handler(s))

	srv := middleware.Logging(mux)
	srv = middleware.GZip(srv)
	srv = middleware.PanicHTTP(srv)

	wsSrv := ws.Handler(s)
	wsSrv = middleware.PanicWS(wsSrv)

	http.Handle("/", srv)
	http.Handle("/ws", wsSrv)

	go stun.ListenAndServe()

	err = http.ListenAndServe(":"+port, nil)
	if err != nil {
		log.Error("http.ListenAndServe() %v", err)
		os.Exit(1)
	}
}
