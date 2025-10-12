package model

import (
	"os"
	"strconv"
	"time"
)

type Room struct {
	ID          string
	StageID     string
	Created     time.Time
	ClientCount int
	Matching    bool

	AvailableAt time.Time
	AloneAt     time.Time
}

const MaximumUsersInRoom = 4

var watchInterval = func() time.Duration {
	if os.Getenv("DEBUG_MATCH_REFRESH_INTERVAL_MSEC") != "" {
		i, _ := strconv.Atoi(os.Getenv("DEBUG_MATCH_REFRESH_INTERVAL_MSEC"))
		return time.Duration(i) * time.Millisecond
	} else {
		return 5 * time.Second
	}
}()

func NewRoom(id string, stageID string, matching bool) *Room {
	return &Room{ID: id, StageID: stageID, Matching: matching, Created: time.Now()}
}

func (r *Room) IsAvailable() bool {
	return MaximumUsersInRoom > r.ClientCount && watchInterval < time.Since(r.AvailableAt)
}

func (r *Room) IsAlone() bool {
	return 1 == r.ClientCount && watchInterval < time.Since(r.AloneAt)
}

func (r *Room) IsNoVacancy() bool {
	return MaximumUsersInRoom <= r.ClientCount
}
