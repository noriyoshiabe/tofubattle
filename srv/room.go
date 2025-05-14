package main

import (
	"sync"
)

var rooms = make(map[string]*Room)
var muRooms sync.Mutex

type Room struct {
	ID      string
	clients map[string]*Client
	mu      sync.Mutex
}

func NewRoom(id string) *Room {
	r := Room{ID: id}
	r.clients = make(map[string]*Client)
	return &r
}

func FindOrCreateRoom(id string) *Room {
	muRooms.Lock()
	room, ok := rooms[id]
	if !ok {
		room = NewRoom(id)
		rooms[id] = room
	}
	muRooms.Unlock()
	return room
}

func (r *Room) Enter(c *Client) {
	r.mu.Lock()
	c.Room = r
	r.clients[c.ID] = c
	r.mu.Unlock()
}

func (r *Room) Leave(c *Client) {
	r.mu.Lock()

	if c.Room == r {
		c.Room = nil
	}

	delete(r.clients, c.ID)

	if len(r.clients) == 0 {
		muRooms.Lock()
		delete(rooms, r.ID)
		muRooms.Unlock()
	}

	r.mu.Unlock()
}

func (r *Room) FindClient(id string) *Client {
	r.mu.Lock()
	ret, _ := r.clients[id]
	r.mu.Unlock()
	return ret
}

func (r *Room) OtherClients(idExcept string) []*Client {
	r.mu.Lock()
	ret := make([]*Client, 0, len(r.clients))
	for id, client := range r.clients {
		if id != idExcept {
			ret = append(ret, client)
		}
	}
	r.mu.Unlock()
	return ret
}
