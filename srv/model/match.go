package model

import (
	"maps"
	"sort"
	"sync"
)

type Match struct {
	Reception    map[string]*Client
	RoomsByStage map[string]map[string]*Room
	mu           sync.Mutex
}

func NewMatch() *Match {
	return &Match{
		Reception:    make(map[string]*Client),
		RoomsByStage: make(map[string]map[string]*Room),
	}
}

func (m *Match) WithLock(fn func()) {
	m.mu.Lock()
	fn()
	m.mu.Unlock()
}

func (m *Match) ClientInReception(stageID string) *Client {
	client, _ := m.Reception[stageID]
	return client
}

func (m *Match) RemoveClientFromReception(stageID string) {
	client, _ := m.Reception[stageID]
	if client != nil {
		client.MatchInfo.Waiting = false
	}
	delete(m.Reception, stageID)
}

func (m *Match) SetClientToReception(stageID string, client *Client) {
	client.MatchInfo.Waiting = true
	m.Reception[stageID] = client
}

func (m *Match) AvailableRoom(stageID string) *Room {
	roomsForStage, ok := m.RoomsByStage[stageID]
	if !ok {
		return nil
	}

	var rooms []*Room
	for room := range maps.Values(roomsForStage) {
		if room.IsAvailable() {
			rooms = append(rooms, room)
		}
	}

	if 0 < len(rooms) {
		sort.SliceStable(rooms, func(i, j int) bool {
			return rooms[i].ClientCount < rooms[j].ClientCount
		})
		return rooms[0]
	}

	return nil
}

func (m *Match) AloneRooms(stageID string) []*Room {
	roomsForStage, ok := m.RoomsByStage[stageID]
	if !ok {
		return nil
	}

	var rooms []*Room
	for room := range maps.Values(roomsForStage) {
		if room.IsAlone() {
			rooms = append(rooms, room)
		}
	}

	return rooms
}

func (m *Match) AddRoomForStage(stageID string, room *Room) {
	roomsForStage, ok := m.RoomsByStage[stageID]
	if !ok {
		roomsForStage = make(map[string]*Room)
		m.RoomsByStage[stageID] = roomsForStage
	}
	roomsForStage[room.ID] = room
}

func (m *Match) RemoveRoomForStage(stageID string, room *Room) {
	roomsForStage, ok := m.RoomsByStage[stageID]
	if ok {
		delete(roomsForStage, room.ID)
	}
}
