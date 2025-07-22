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

	http.Handle("/", middleware.Logging(static.Handler()))
	http.Handle("/ws", ws.Handler(s))
	http.Handle("/api/", middleware.Logging(api.Handler(s)))
	http.Handle("/admin/", middleware.Logging(admin.Handler(s)))

	go stun.ListenAndServe()

	err = http.ListenAndServe(":"+port, nil)
	if err != nil {
		log.Error("http.ListenAndServe() %v", err)
		os.Exit(1)
	}
}
