package model

import (
	"maps"
	"slices"
	"sort"
	"sync"
)

type Match struct {
	Reception        map[string]string
	RoomIDsByStageID map[string]map[string]struct{}
	mu               sync.Mutex
}

func NewMatch() *Match {
	return &Match{
		Reception:        make(map[string]string),
		RoomIDsByStageID: make(map[string]map[string]struct{}),
	}
}

func (m *Match) WithLock(fn func()) {
	m.mu.Lock()
	fn()
	m.mu.Unlock()
}

func (m *Match) ClientInReception(stageID string) *Client {
	clientID, _ := m.Reception[stageID]
	return FindClient(clientID)
}

func (m *Match) RemoveClientFromReception(client *Client) {
	client.MatchInfo.Waiting = false
	delete(m.Reception, client.MatchInfo.StageID)
}

func (m *Match) SetClientToReception(stageID string, client *Client) {
	client.MatchInfo.Waiting = true
	m.Reception[stageID] = client.ID
}

func (m *Match) RoomsByStageID() map[string][]*Room {
	ret := make(map[string][]*Room)
	for stageID, roomIDsSet := range m.RoomIDsByStageID {
		roomIDs := slices.Collect(maps.Keys(roomIDsSet))
		ret[stageID] = FindRooms(roomIDs)
	}
	return ret
}

func (m *Match) AvailableRoom(stageID string) *Room {
	roomIDsForStage, ok := m.RoomIDsByStageID[stageID]
	if !ok {
		return nil
	}

	var rooms []*Room
	roomIDs := slices.Collect(maps.Keys(roomIDsForStage))
	roomsForStage := FindRooms(roomIDs)

	for _, room := range roomsForStage {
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
	roomIDsForStage, ok := m.RoomIDsByStageID[stageID]
	if !ok {
		return nil
	}

	roomIDs := slices.Collect(maps.Keys(roomIDsForStage))
	roomsForStage := FindRooms(roomIDs)

	var rooms []*Room
	for _, room := range roomsForStage {
		if room.IsAlone() {
			rooms = append(rooms, room)
		}
	}

	return rooms
}

func (m *Match) AddRoomForStage(stageID string, room *Room) {
	roomIDsForStage, ok := m.RoomIDsByStageID[stageID]
	if !ok {
		roomIDsForStage = make(map[string]struct{})
		m.RoomIDsByStageID[stageID] = roomIDsForStage
	}
	roomIDsForStage[room.ID] = struct{}{}
}

func (m *Match) RemoveRoomForStageID(stageID string, room *Room) {
	roomIDsForStage, ok := m.RoomIDsByStageID[stageID]
	if ok {
		delete(roomIDsForStage, room.ID)
	}
}
