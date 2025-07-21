package store

import (
	"tofu/model"
)

type ClientStore struct {
}

func (cs *ClientStore) Save(client *model.Client) error {
	return nil
}

func (cs *ClientStore) Delete(client *model.Client) error {
	return nil
}

func (cs *ClientStore) FindByID(id string) (*model.Client, error) {
	return nil, nil
}

func (cs *ClientStore) FindByIDs(ids []string) ([]*model.Client, error) {
	return nil, nil
}

func (cs *ClientStore) PublishToUnicast(clientID string, msg string) error {
	return nil
}

func (cs *ClientStore) PublishToBroadcast(msg string) error {
	return nil
}

func (cs *ClientStore) SubscribeMessage(func(clientID string, msg string)) error {
	return nil
}
