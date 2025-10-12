package main

import (
	"io"
	"log"
	"net/http"
)

const baseURL = "http://localhost:8080"

type Admin struct {
}

func NewAdmin() *Admin {
	return &Admin{}
}

func (a *Admin) Rooms() {
	res, _ := http.Get(baseURL + "/admin/rooms")
	defer res.Body.Close()

	data, _ := io.ReadAll(res.Body)
	log.Printf("/admin/rooms\n%s\n", string(data))
}

func (a *Admin) Room(roomID string) {
	res, _ := http.Get(baseURL + "/admin/rooms/" + roomID)
	defer res.Body.Close()

	data, _ := io.ReadAll(res.Body)
	log.Printf("/admin/rooms/%s\n%s\n", roomID, string(data))
}

func (a *Admin) RoomClients(roomID string) {
	res, _ := http.Get(baseURL + "/admin/rooms/" + roomID + "/clients")
	defer res.Body.Close()

	data, _ := io.ReadAll(res.Body)
	log.Printf("/admin/rooms/%s/clients\n%s\n", roomID, string(data))
}

func (a *Admin) Match() {
	res, _ := http.Get(baseURL + "/admin/match")
	defer res.Body.Close()

	data, _ := io.ReadAll(res.Body)
	log.Printf("/admin/match\n%s\n", string(data))
}
