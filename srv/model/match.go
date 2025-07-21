package model

type Match struct {
	Reception        map[string]string
	RoomIDsByStageID map[string]map[string]struct{}
}

func NewMatch() *Match {
	return &Match{
		Reception:        make(map[string]string),
		RoomIDsByStageID: make(map[string]map[string]struct{}),
	}
}
