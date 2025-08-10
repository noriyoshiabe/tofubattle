package store

import (
	"strings"

	"github.com/redis/go-redis/v9"
)

type AdminStore struct {
	*Store
}

const AdminChannel = "ch:admin"

func (s *AdminStore) PublishMessage(cmd string, msg string) error {
	return s.rdb.Publish(s.ctx, AdminChannel, cmd+"|"+msg).Err()
}

func (s *AdminStore) SubscribeMessage(callback func(cmd string, msg string)) error {
	sub := s.rdb.Subscribe(s.ctx, AdminChannel)

	for {
		v, err := sub.Receive(s.ctx)
		if err != nil {
			return err
		}

		switch m := v.(type) {
		case *redis.Message:
			cmdMsg := strings.SplitN(m.Payload, "|", 2)
			callback(cmdMsg[0], cmdMsg[1])
		}
	}
}

func (s *AdminStore) RedisInfo() (string, error) {
	return s.rdb.Info(s.ctx).Result()
}
