package model

import (
	"time"
)

type Room struct {
	ID          string
	StageID     string
	Created     time.Time
	ClientCount int
	Matching    bool

	BeAvailableAt time.Time
	BeAloneAt     time.Time
}

const MaximumUsersInRoom = 4

func NewRoom(id string, stageID string, matching bool) *Room {
	return &Room{ID: id, StageID: stageID, Matching: matching, Created: time.Now()}
}

func (r *Room) IsAvailable() bool {
	return MaximumUsersInRoom > r.ClientCount && 5*time.Second < time.Since(r.BeAvailableAt)
}

func (r *Room) IsAlone() bool {
	return 1 == r.ClientCount && 5*time.Second < time.Since(r.BeAloneAt)
}

func (r *Room) IsNoVacancy() bool {
	return MaximumUsersInRoom <= r.ClientCount
}
