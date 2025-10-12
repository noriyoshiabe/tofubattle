package main

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/redis/go-redis/v9"
)

const (
	ClientPrefix = "cilent:"
	ClientSet    = "set:client"
	ClientSSet   = "sset:client"

	RoomPrefix          = "room:"
	RoomSSet            = "sset:room"
	RoomClientSetFormat = "set:room:%v:client"

	Reception                = "reception"
	MatchStageSet            = "set:match:stage"
	MatchStageRoomSSetFormat = "sset:match:stage:%s:room"
)

func RoomClientSet(roomID string) string {
	return fmt.Sprintf(RoomClientSetFormat, roomID)
}

func MatchStageRoomSSet(stageID string) string {
	return fmt.Sprintf(MatchStageRoomSSetFormat, stageID)
}

type Store struct {
	rdb *redis.Client
	ctx context.Context
}

func NewStore() *Store {
	return &Store{
		rdb: redis.NewClient(&redis.Options{}),
		ctx: context.Background(),
	}
}

func (s *Store) FlushDB() {
	_, err := s.rdb.FlushDB(s.ctx).Result()
	if err != nil {
		panic(err)
	}
}

func (s *Store) SScan(key string) []string {
	results, _, err := s.rdb.SScan(s.ctx, key, 0, "", 10000).Result()
	if err != nil && err != redis.Nil {
		panic(err)
	}
	return results
}

func (s *Store) ZRange(key string) []string {
	results, err := s.rdb.ZRange(s.ctx, key, 0, 10000).Result()
	if err != nil && err != redis.Nil {
		panic(err)
	}
	return results
}

func (s *Store) HGetAll(key string) map[string]string {
	results, err := s.rdb.HGetAll(s.ctx, key).Result()
	if err != nil && err != redis.Nil {
		panic(err)
	}
	return results
}

func (s *Store) Keys(pattern string) []string {
	results, err := s.rdb.Keys(s.ctx, pattern).Result()
	if err != nil && err != redis.Nil {
		panic(err)
	}
	return results
}

func (s *Store) GetJSON(key string) map[string]interface{} {
	result, err := s.rdb.Get(s.ctx, key).Result()
	if err != nil && err != redis.Nil {
		panic(err)
	}
	return s.UnmarshalToMap(result)
}

func (s *Store) UnmarshalToMap(data string) map[string]interface{} {
	var result map[string]interface{}
	err := json.Unmarshal([]byte(data), &result)
	if err != nil {
		panic(err)
	}
	return result
}
