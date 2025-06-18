package main

import (
	"bufio"
	"context"
	_ "embed"
	"encoding/json"
	"fmt"
	"golang.org/x/net/websocket"
	"html/template"
	"net/http"
	"os"
	"os/exec"
	"strconv"
	"time"
)

//go:embed template/layout.html
var templateLayout string

//go:embed template/adminconfig.html
var templateAdminConfig string

func adminHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/admin/killmyself", adminKillmyself)
	mux.HandleFunc("/admin/stat", adminStat)
	mux.HandleFunc("/admin/rooms", adminRooms)
	mux.HandleFunc("/admin/rooms/{room_id}", adminRoom)
	mux.HandleFunc("/admin/rooms/{room_id}/clients", adminRoomClients)
	mux.HandleFunc("GET /admin/config", adminConfigEdit)
	mux.HandleFunc("POST /admin/config", adminConfigUpdate)
	mux.HandleFunc("POST /admin/config/reset", adminConfigReset)
	return mux
}

func adminKillmyself(w http.ResponseWriter, req *http.Request) {
	log.Info("called killmyself()")
	fmt.Fprintf(w, "I will kill myself after this response.")

	go func() {
		time.Sleep(1 * time.Second)
		log.Info("bye.")
		os.Exit(0)
	}()
}

func adminStat(w http.ResponseWriter, _ *http.Request) {
	log.Info("called adminStat()")

	file, err := os.Open("/proc/meminfo")
	if err != nil {
		log.Error("/proc/meminfo open failed.", "err", err)
		http.Error(w, "/proc/meminfo open failed.", http.StatusInternalServerError)
		return
	}
	defer file.Close()

	cmd := exec.CommandContext(context.Background(), "/usr/bin/df")
	out, err := cmd.CombinedOutput()
	if err != nil {
		log.Error("/usr/bin/df failed.", "err", err)
		http.Error(w, "/usr/bin/df.", http.StatusInternalServerError)
		return
	}

	fmt.Fprintf(w, "[/proc/meminfo]\n")

	bufio.NewScanner(file)
	scanner := bufio.NewScanner(file)

	for scanner.Scan() {
		fmt.Fprintf(w, "%s\n", scanner.Text())
	}

	fmt.Fprintf(w, "\n")
	fmt.Fprintf(w, "[/usr/bin/df]\n")

	w.Write(out)
}

func adminRooms(w http.ResponseWriter, _ *http.Request) {
	log.Info("called adminRooms()")
	rooms := AllRooms()
	if rooms == nil {
		rooms = []*Room{}
	}
	json, _ := json.MarshalIndent(rooms, "", "  ")
	w.Write(json)
}

func adminRoom(w http.ResponseWriter, r *http.Request) {
	log.Info("called adminRoom()")
	room := FindRoom(r.PathValue("room_id"))
	json, _ := json.MarshalIndent(room, "", "  ")
	w.Write(json)
}

func adminRoomClients(w http.ResponseWriter, r *http.Request) {
	log.Info("called adminRoomClients()")

	room := FindRoom(r.PathValue("room_id"))
	if room == nil {
		json, _ := json.MarshalIndent([]*Client{}, "", "  ")
		w.Write(json)
		return
	}

	clients := room.AllClients()
	if clients == nil {
		clients = []*Client{}
	}

	json, _ := json.MarshalIndent(clients, "", "  ")
	w.Write(json)
}

func adminConfigEdit(w http.ResponseWriter, r *http.Request) {
	log.Info("called adminConfigEdit()")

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

	err := tmpl.Execute(w, config)
	if err != nil {
		log.Error("tmpl.Execute() failed.", "err", err)
		http.Error(w, "Internal Server Error", http.StatusInternalServerError)
		return
	}
}

func adminConfigUpdate(w http.ResponseWriter, r *http.Request) {
	log.Info("called adminConfigUpdate()")

	intValue := func(r *http.Request, name string) int {
		v, _ := strconv.Atoi(r.FormValue(name))
		return v
	}

	boolValue := func(r *http.Request, name string) bool {
		return r.FormValue(name) == "1"
	}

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

	config.Save()

	w.Header().Set("location", "/admin/config")
	w.WriteHeader(http.StatusMovedPermanently)

	msg := config.ToMessage()
	go broadcastConfig(msg)
}

func adminConfigReset(w http.ResponseWriter, r *http.Request) {
	log.Info("called adminConfigReset()")

	config.Reset()
	config.Save()

	w.Header().Set("location", "/admin/config")
	w.WriteHeader(http.StatusMovedPermanently)

	msg := config.ToMessage()
	go broadcastConfig(msg)
}

func broadcastConfig(msg string) {
	log.Info("called broadcastConfig()", "msg", msg)

	for _, room := range AllRooms() {
		for _, client := range room.AllClients() {
			err := websocket.Message.Send(client.Conn, msg)
			if err != nil {
				log.Error("websocket.Message.Send() failed on broadcast config.", "to", client.ID, "err", err)
			}
		}
	}
}
