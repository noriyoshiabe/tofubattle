package admin

import (
	_ "embed"
	"fmt"
	"golang.org/x/net/websocket"
	"html/template"
	"net/http"
	"strconv"

	"tofu/middleware/log"
	"tofu/model"
)

//go:embed template/layout.html
var templateLayout string

//go:embed template/config.html
var templateAdminConfig string

func (h *adminHandler) ConfigEdit(w http.ResponseWriter, r *http.Request) {
	funcMap := template.FuncMap{
		"ternary": func(vt interface{}, vf interface{}, v bool) interface{} {
			if v {
				return vt
			} else {
				return vf
			}
		},
	}

	tmpl := template.New("tmpl").Funcs(funcMap)
	tmpl = template.Must(tmpl.Parse(templateLayout))
	tmpl = template.Must(tmpl.Parse(templateAdminConfig))

	err := tmpl.Execute(w, model.ConfigInstance())
	if err != nil {
		log.Error("tmpl.Execute() failed.", "err", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
}

func (h *adminHandler) ConfigUpdate(w http.ResponseWriter, r *http.Request) {
	intValue := func(r *http.Request, name string) int {
		v, _ := strconv.Atoi(r.FormValue(name))
		return v
	}

	boolValue := func(r *http.Request, name string) bool {
		return r.FormValue(name) == "1"
	}

	config := model.ConfigInstance()

	config.Player.Speed.Default = intValue(r, "Player_Speed_Default")
	config.Player.Speed.Down = intValue(r, "Player_Speed_Down")
	config.Player.Speed.Up = intValue(r, "Player_Speed_Up")
	config.Shot.Speed.Default = intValue(r, "Shot_Speed_Default")
	config.Shot.Speed.Down = intValue(r, "Shot_Speed_Down")
	config.Shot.Speed.Up = intValue(r, "Shot_Speed_Up")
	config.AutoFire.Enable = boolValue(r, "AutoFire_Enable")
	config.AutoFire.Interval = intValue(r, "AutoFire_Interval")
	config.AutoRecovery.Enable = boolValue(r, "AutoRecovery_Enable")
	config.AutoRecovery.Interval = intValue(r, "AutoRecovery_Interval")

	err := config.Save()
	if err != nil {
		log.Error("config.Save() failed.", "err", err)
		w.WriteHeader(http.StatusInternalServerError)
		fmt.Fprintf(w, "config.Save() failed. err=%v", err)
		return
	}

	w.Header().Set("location", "/admin/config")
	w.WriteHeader(http.StatusMovedPermanently)

	msg := config.ToMessage()
	go broadcastConfig(msg)
}

func (h *adminHandler) ConfigReset(w http.ResponseWriter, r *http.Request) {
	config := model.ConfigInstance()

	config.Reset()

	err := config.Save()
	if err != nil {
		log.Error("config.Save() failed.", "err", err)
		w.WriteHeader(http.StatusInternalServerError)
		fmt.Fprintf(w, "config.Save() failed. err=%v", err)
		return
	}

	w.Header().Set("location", "/admin/config")
	w.WriteHeader(http.StatusMovedPermanently)

	msg := config.ToMessage()
	go broadcastConfig(msg)
}

func broadcastConfig(msg string) {
	for _, room := range model.AllRooms() {
		for _, client := range room.AllClients() {
			err := websocket.Message.Send(client.Conn, msg)
			if err != nil {
				log.Error("websocket.Message.Send() failed on broadcast config.", "to", client.ID, "err", err)
			}
		}
	}
}
