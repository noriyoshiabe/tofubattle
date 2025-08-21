package admin

import (
	_ "embed"
	"fmt"
	"html/template"
	"net/http"
	"strconv"

	"tofu/middleware/log"
	"tofu/model"
)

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

	config, err := h.s.Config.LoadOrNew()
	h.TraceStoreError(err)

	err = tmpl.Execute(w, config)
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

	config, err := h.s.Config.LoadOrNew()
	h.TraceStoreError(err)

	config.Player.Speed.Default = intValue(r, "Player_Speed_Default")
	config.Player.Speed.Down = intValue(r, "Player_Speed_Down")
	config.Player.Speed.Up = intValue(r, "Player_Speed_Up")
	config.Shot.Speed.Default = intValue(r, "Shot_Speed_Default")
	config.Shot.Speed.Down = intValue(r, "Shot_Speed_Down")
	config.Shot.Speed.Up = intValue(r, "Shot_Speed_Up")
	config.AutoFire.Interval = intValue(r, "AutoFire_Interval")
	config.AutoRecovery.Interval = intValue(r, "AutoRecovery_Interval")
	config.MovingCycle.Knife = intValue(r, "MovingCycle_Knife")

	err = h.s.Config.Save(config)
	h.TraceStoreError(err)

	if err != nil {
		log.Error("config.Save() failed.", "err", err)
		w.WriteHeader(http.StatusInternalServerError)
		fmt.Fprintf(w, "config.Save() failed. err=%v", err)
		return
	}

	w.Header().Set("location", "/admin/config")
	w.WriteHeader(http.StatusMovedPermanently)

	msg := config.ToMessage()
	go h.broadcastConfig(msg)
}

func (h *adminHandler) ConfigReset(w http.ResponseWriter, r *http.Request) {
	config, err := h.s.Config.LoadOrNew()
	h.TraceStoreError(err)

	config.Reset()

	err = h.s.Config.Save(config)
	h.TraceStoreError(err)

	if err != nil {
		log.Error("config.Save() failed.", "err", err)
		w.WriteHeader(http.StatusInternalServerError)
		fmt.Fprintf(w, "config.Save() failed. err=%v", err)
		return
	}

	w.Header().Set("location", "/admin/config")
	w.WriteHeader(http.StatusMovedPermanently)

	msg := config.ToMessage()
	go h.broadcastConfig(msg)
}

func (h *adminHandler) broadcastConfig(msg string) {
	var clients []*model.Client
	var cursor uint64 = 0
	var err error

	for {
		clients, cursor, err = h.s.Client.Scan(cursor, 100)
		h.TraceStoreError(err)

		for _, client := range clients {
			err = h.s.Client.PublishMessage(client.ID, msg)
			h.TraceStoreError(err)
		}

		if cursor == 0 {
			break
		}
	}
}
