package store

import (
	"tofu/model"
)

type RoomStore struct {
}

func (rs *RoomStore) Save(room *model.Room) error {
	return nil
}

func (rs *RoomStore) FindByID(id string) (*model.Room, error) {
	return nil, nil
}

func (rs *RoomStore) FindByIDs(ids []string) ([]*model.Room, error) {
	return nil, nil
}

func (rs *RoomStore) FindAll() ([]*model.Room, error) {
	return nil, nil
}

func (rs *RoomStore) FindClientIDsByRoomID(roomID string) ([]string, error) {
	return nil, nil
}

func (rs *RoomStore) DeleteClientIDForRoomID(roomID string, clientID string) error {
	return nil
}

func (rs *RoomStore) AddClientIDForRoom(room *model.Room, clientID string) error {
	return nil
}

func (rs *RoomStore) PublishToRelay(roomID string, msg string) error {
	return nil
}
