package store

import (
	"tofu/model"
)

type MatchStore struct {
}

func (ms *MatchStore) WithLock(fn func()) {
}

func (ms *MatchStore) Reception() (map[string]string, error) {
	return nil, nil
}

func (ms *MatchStore) ReceptionStageIDs() ([]string, error) {
	return nil, nil
}

func (ms *MatchStore) ReceptionClientIDForStageID(stageID string) (string, error) {
	return "", nil
}

func (ms *MatchStore) UpdateMatchingRoomClientCount(room *model.Room) error {
	return nil
}

func (ms *MatchStore) SetClientIDToReception(stageID string, clientID string) error {
	return nil
}

func (ms *MatchStore) DeleteClientIDFromReception(stageID string, clientID string) error {
	return nil
}

func (ms *MatchStore) RoomIDsForStage(stageID string) ([]string, error) {
	return nil, nil
}

func (ms *MatchStore) RoomIDsForStageIDByLeastClientCount(stageID string, pageSize int, callback func(roomID string, clientCount int) (bool, error)) error {
	return nil
}

func (ms *MatchStore) AddRoomIDForStageID(stageID string, roomID string) error {
	return nil
}

func (ms *MatchStore) DeleteRoomIDForStageID(stageID string, roomID string) error {
	return nil
}
