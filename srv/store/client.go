package store

import (
	"strings"

	"tofu/model"

	"github.com/redis/go-redis/v9"
)

type ClientStore struct {
	*Store
}

const ClientPrefix = "cilent:"
const ClientSet = "set:client"
const ClientChannel = "ch:client"

func (s *ClientStore) Save(client *model.Client) error {
	err := s.rdb.Set(s.ctx, ClientPrefix+client.ID, s.Marshal(client), 0).Err()
	if err != nil {
		return err
	}
	return s.rdb.SAdd(s.ctx, ClientSet, client.ID).Err()
}

func (s *ClientStore) Delete(client *model.Client) error {
	err := s.rdb.Del(s.ctx, ClientPrefix+client.ID).Err()
	if err != nil {
		return err
	}
	return s.rdb.SRem(s.ctx, ClientSet, client.ID).Err()
}

func (s *ClientStore) FindByID(id string) (*model.Client, error) {
	var ret model.Client

	data, err := s.rdb.Get(s.ctx, ClientPrefix+id).Result()
	if err != nil {
		return nil, err
	}

	err = s.Unmarshal(&ret, data)

	if err != nil {
		return nil, err
	} else {
		return &ret, nil
	}
}

func (s *ClientStore) FindByIDs(ids []string) ([]*model.Client, error) {
	// TODO: MGET
	ret := []*model.Client{}

	for _, id := range ids {
		client, err := s.FindByID(id)
		if err != nil {
			return nil, err
		}
		ret = append(ret, client)
	}

	return ret, nil
}

func (s *ClientStore) FindAllIDs() ([]string, error) {
	// TODO: SSCAN
	return s.rdb.SMembers(s.ctx, ClientSet).Result()
}

func (s *ClientStore) PublishMessage(clientID string, msg string) error {
	return s.rdb.Publish(s.ctx, ClientChannel, clientID+"|"+msg).Err()
}

func (s *ClientStore) SubscribeMessage(callback func(clientID string, msg string)) error {
	sub := s.rdb.Subscribe(s.ctx, ClientChannel)

	for {
		v, err := sub.Receive(s.ctx)
		if err != nil {
			return err
		}

		switch m := v.(type) {
		case *redis.Message:
			idMsg := strings.SplitN(m.Payload, "|", 2)
			callback(idMsg[0], idMsg[1])
		}
	}
}
