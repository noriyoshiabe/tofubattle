package main

import (
	"bufio"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"time"
)

func adminHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("/admin/killmyself", adminKillmyself)
	mux.HandleFunc("/admin/stat", adminStat)
	mux.HandleFunc("/admin/rooms", adminRooms)
	mux.HandleFunc("/admin/rooms/{room_id}", adminRoom)
	mux.HandleFunc("/admin/rooms/{room_id}/clients", adminRoomClients)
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
