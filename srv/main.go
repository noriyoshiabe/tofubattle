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

	acmeChallengeRoot := os.Getenv("ACME_CHALLENGE_ROOT")
	if acmeChallengeRoot != "" {
		http.Handle("/.well-known/acme-challenge/", http.FileServer(http.Dir(acmeChallengeRoot)))
	}

	statMux := http.NewServeMux()
	statMux.Handle("/ws_stat", wsStat)

	statSrv := http.Server{Addr: ":9090", Handler: statMux}
	go statSrv.ListenAndServe()

	if port == "443" {
		httpSrv := http.Server{Addr: ":80", Handler: middleware.RedirectToHTTPS()}
		go httpSrv.ListenAndServe()

		err := http.ListenAndServeTLS(":"+port, os.Getenv("SSL_CERTIFICATE"), os.Getenv("SSL_CERTIFICATE_KEY"), nil)
		if err != nil {
			log.Error("http.ListenAndServeTLS() %v", err)
			os.Exit(1)
		}
	} else {
		err := http.ListenAndServe(":"+port, nil)
		if err != nil {
			log.Error("http.ListenAndServe() %v", err)
			os.Exit(1)
		}
	}
}
