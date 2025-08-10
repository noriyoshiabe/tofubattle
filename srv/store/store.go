package store

import (
	"context"
	"encoding/json"
	"errors"
	"os"

	"github.com/redis/go-redis/v9"
)

type Store struct {
	rdb *redis.Client
	ctx context.Context

	Client      *ClientStore
	Match       *MatchStore
	Room        *RoomStore
	Config      *ConfigStore
	Maintenance *MaintenanceStore
	Admin       *AdminStore
}

var BreakIteration = errors.New("BreakIteration")

func NewStore() *Store {
	rdb := redis.NewClient(&redis.Options{
		Addr: os.Getenv("REDIS_ADDRESS"),
	})

	ctx := context.Background()

	s := &Store{
		rdb: rdb,
		ctx: ctx,
	}

	s.Client = &ClientStore{s}
	s.Match = &MatchStore{s}
	s.Room = &RoomStore{s}
	s.Config = &ConfigStore{s}
	s.Maintenance = &MaintenanceStore{s}
	s.Admin = &AdminStore{s}

	return s
}

func (s *Store) FlushDB() (string, error) {
	return s.rdb.FlushDB(s.ctx).Result()
}

func (s *Store) Marshal(m interface{}) []byte {
	v, _ := json.Marshal(m)
	return v
}

func (s *Store) Unmarshal(r interface{}, d string) error {
	return json.Unmarshal([]byte(d), r)
}

func (s *Store) Z(member interface{}, score float64) redis.Z {
	return redis.Z{
		Member: member,
		Score:  score,
	}
}
