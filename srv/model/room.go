package model

import (
	"maps"
	"slices"
	"sync"
	"time"

	"tofu/util"
)

type Room struct {
	ID          string
	StageID     string
	Created     time.Time
	ClientCount int
	Matching    bool

	beAvailableAt time.Time
	beAloneAt     time.Time

	clientIDs map[string]struct{}
	mu        sync.Mutex
}

const MaximumUsersInRoom = 4

var rooms = make(map[string]*Room)
var muRooms sync.Mutex

func NewRoom(id string, stageID string, matching bool) *Room {
	r := Room{ID: id, StageID: stageID, Matching: matching, Created: time.Now()}
	r.clientIDs = make(map[string]struct{})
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

func FindRooms(ids []string) []*Room {
	ret := []*Room{}
	for _, id := range ids {
		room := FindRoom(id)
		if room != nil {
			ret = append(ret, room)
		}
	}
	return ret
}

func (r *Room) Enter(c *Client) {
	r.mu.Lock()

	c.RoomID = r.ID

	r.clientIDs[c.ID] = struct{}{}
	r.ClientCount = len(r.clientIDs)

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

	delete(r.clientIDs, c.ID)

	if len(r.clientIDs) == 0 {
		muRooms.Lock()
		delete(rooms, r.ID)
		muRooms.Unlock()
	}

	if MaximumUsersInRoom == r.ClientCount && MaximumUsersInRoom-1 == len(r.clientIDs) {
		r.beAvailableAt = time.Now()
	}

	r.ClientCount = len(r.clientIDs)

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
	return util.EmptySliceIfNil(ret)
}

func (r *Room) FindClient(id string) *Client {
	_, ok := r.clientIDs[id]
	if ok {
		return FindClient(id)
	} else {
		return nil
	}
}

func (r *Room) OtherClientIDs(idExcept string) []string {
	r.mu.Lock()
	ret := make([]string, 0, len(r.clientIDs))
	for id := range r.clientIDs {
		if id != idExcept {
			ret = append(ret, id)
		}
	}
	r.mu.Unlock()
	return ret
}

func (r *Room) AllClientIDs() []string {
	r.mu.Lock()
	ret := slices.Collect(maps.Keys(r.clientIDs))
	r.mu.Unlock()
	return util.EmptySliceIfNil(ret)
}
