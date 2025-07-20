package model

import (
	"maps"
	"slices"
	"sync"
	"time"
)

type Room struct {
	ID          string
	StageID     string
	Created     time.Time
	ClientCount int
	Matching    bool

	beAvailableAt time.Time
	beAloneAt     time.Time

	clients map[string]*Client
	mu      sync.Mutex
}

const MaximumUsersInRoom = 4

var rooms = make(map[string]*Room)
var muRooms sync.Mutex

func NewRoom(id string, stageID string, matching bool) *Room {
	r := Room{ID: id, StageID: stageID, Matching: matching, Created: time.Now()}
	r.clients = make(map[string]*Client)
	return &r
}

func FindOrCreateRoom(id string, stageID string, matching bool) (*Room, bool) {
	created := false

	muRooms.Lock()
	room, ok := rooms[id]
	if !ok {
		room = NewRoom(id, stageID, matching)
		rooms[id] = room
		created = true
	}
	muRooms.Unlock()

	return room, created
}

func FindRoom(id string) *Room {
	muRooms.Lock()
	room, _ := rooms[id]
	muRooms.Unlock()
	return room
}

func (r *Room) Enter(c *Client) {
	r.mu.Lock()

	c.RoomID = r.ID

	r.clients[c.ID] = c
	r.ClientCount = len(r.clients)

	if 1 == r.ClientCount {
		r.beAloneAt = time.Now()
	}

	r.mu.Unlock()
}

func (r *Room) Leave(c *Client) {
	r.mu.Lock()

	if c.RoomID == r.ID {
		c.RoomID = ""
	}

	delete(r.clients, c.ID)

	if len(r.clients) == 0 {
		muRooms.Lock()
		delete(rooms, r.ID)
		muRooms.Unlock()
	}

	if MaximumUsersInRoom == r.ClientCount && MaximumUsersInRoom-1 == len(r.clients) {
		r.beAvailableAt = time.Now()
	}

	r.ClientCount = len(r.clients)

	if 1 == r.ClientCount {
		r.beAloneAt = time.Now()
	}

	r.mu.Unlock()
}

func (r *Room) IsAvailable() bool {
	r.mu.Lock()
	ret := MaximumUsersInRoom > r.ClientCount && 5*time.Second < time.Since(r.beAvailableAt)
	r.mu.Unlock()
	return ret
}

func (r *Room) IsAlone() bool {
	r.mu.Lock()
	ret := 1 == r.ClientCount && 5*time.Second < time.Since(r.beAloneAt)
	r.mu.Unlock()
	return ret
}

func (r *Room) IsNoVacancy() bool {
	r.mu.Lock()
	ret := MaximumUsersInRoom <= r.ClientCount
	r.mu.Unlock()
	return ret
}

func AllRooms() []*Room {
	muRooms.Lock()
	ret := slices.Collect(maps.Values(rooms))
	muRooms.Unlock()
	return ret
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

func (r *Room) AllClients() []*Client {
	r.mu.Lock()
	ret := slices.Collect(maps.Values(r.clients))
	r.mu.Unlock()
	return ret
}

func (r *Room) AllClientIDs() []string {
	r.mu.Lock()
	ret := slices.Collect(maps.Keys(r.clients))
	r.mu.Unlock()
	if ret == nil {
		ret = []string{}
	}
	return ret
}
