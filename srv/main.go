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

	match := model.NewMatch()

	http.Handle("/ws", ws.Handler(match))
	http.Handle("/", middleware.Logging(static.Handler()))
	http.Handle("/api/", middleware.Logging(api.Handler()))
	http.Handle("/admin/", middleware.Logging(admin.Handler(match)))

	err = http.ListenAndServe(":"+port, nil)
	if err != nil {
		log.Error("http.ListenAndServe() %v", err)
		os.Exit(1)
	}
}
