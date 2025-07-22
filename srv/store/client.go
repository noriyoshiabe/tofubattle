package store

import (
	"strings"

	"tofu/model"

	"github.com/redis/go-redis/v9"
	"github.com/samber/lo"
)

type ClientStore struct {
	*Store
}

const ClientPrefix = "cilent:"
const ClientSSet = "sset:client"
const ClientChannel = "ch:client"

func (s *ClientStore) Save(client *model.Client) error {
	err := s.rdb.Set(s.ctx, ClientPrefix+client.ID, s.Marshal(client), 0).Err()
	if err != nil {
		return err
	}
	return s.rdb.ZAdd(s.ctx, ClientSSet, s.Z(client.ID, float64(client.Connected.Unix()))).Err()
}

func (s *ClientStore) Delete(client *model.Client) error {
	err := s.rdb.Del(s.ctx, ClientPrefix+client.ID).Err()
	if err != nil {
		return err
	}
	return s.rdb.ZRem(s.ctx, ClientSSet, client.ID).Err()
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
	ret := []*model.Client{}
	keys := lo.Map(ids, func(id string, _ int) string { return ClientPrefix + id })

	dataSlice, err := s.rdb.MGet(s.ctx, keys...).Result()
	if err != nil {
		return nil, err
	}

	for _, data := range dataSlice {
		var c model.Client
		switch str := data.(type) {
		case string:
			err := s.Unmarshal(&c, str)
			if err != nil {
				return nil, err
			}
		default:
			continue
		}
		ret = append(ret, &c)
	}

	return ret, nil
}

func (s *ClientStore) FindByPagination(page int, per int) ([]*model.Client, error) {
	from := (page - 1) * per
	to := from + (per - 1)

	ids, err := s.rdb.ZRange(s.ctx, ClientSSet, int64(from), int64(to)).Result()
	if err != nil {
		return nil, err
	}

	if 0 == len(ids) {
		return []*model.Client{}, nil
	} else {
		return s.FindByIDs(ids)
	}
}

func (s *ClientStore) Count() (int64, error) {
	return s.rdb.ZCard(s.ctx, ClientSSet).Result()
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
