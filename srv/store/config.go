package store

import (
	"tofu/model"

	"github.com/redis/go-redis/v9"
)

type ConfigStore struct {
	*Store
}

const Config = "config"

func (s *ConfigStore) LoadOrNew() (*model.Config, error) {
	var ret model.Config

	data, err := s.rdb.Get(s.ctx, Config).Result()

	if err != nil {
		if err != redis.Nil {
			return nil, err
		} else {
			return model.NewConfig(), nil
		}
	}

	err = s.Unmarshal(&ret, data)
	return &ret, nil
}

func (s *ConfigStore) Save(config *model.Config) error {
	return s.rdb.Set(s.ctx, Config, s.Marshal(config), 0).Err()
}
