package store

import (
	"fmt"
	"time"

	"tofu/model"
	"tofu/util"
)

type RoomStore struct {
	*Store
}

const RoomPrefix = "room:"
const RoomLockPrefix = "nx:room:"
const RoomSSet = "sset:room"
const RoomClientSetFormat = "set:room:%v:client"

func (s *RoomStore) WithLock(roomID string, fn func() error) error {
	err := s.rdb.SetNX(s.ctx, RoomLockPrefix+roomID, "lock", 5*time.Second).Err()
	if err != nil {
		return err
	}

	err = fn()
	if err != nil {
		return err
	}

	return s.rdb.Del(s.ctx, RoomLockPrefix+roomID).Err()
}

func (s *RoomStore) Save(room *model.Room) error {
	return s.WithLock(room.ID, func() error {
		err := s.rdb.Set(s.ctx, RoomPrefix+room.ID, s.Marshal(room), 0).Err()
		if err != nil {
			return err
		}
		return s.rdb.ZAdd(s.ctx, RoomSSet, s.Z(room.ID, float64(room.Created.Unix()))).Err()
	})
}

func (s *RoomStore) FindByID(id string) (*model.Room, error) {
	var ret model.Room

	data, err := s.rdb.Get(s.ctx, RoomPrefix+id).Result()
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

func (s *RoomStore) FindByIDs(ids []string) ([]*model.Room, error) {
	ret := []*model.Room{}
	keys := util.Map(ids, func(id string) string { return RoomPrefix + id })

	dataSlice, err := s.rdb.MGet(s.ctx, keys...).Result()
	if err != nil {
		return nil, err
	}

	for _, data := range dataSlice {
		var c model.Room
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

func (s *RoomStore) FindByPagination(page int, per int) ([]*model.Room, error) {
	from := (page - 1) * per
	to := from + (per - 1)

	ids, err := s.rdb.ZRange(s.ctx, RoomSSet, int64(from), int64(to)).Result()
	if err != nil {
		return nil, err
	}

	if 0 == len(ids) {
		return []*model.Room{}, nil
	} else {
		return s.FindByIDs(ids)
	}
}

func (s *RoomStore) Count() (int64, error) {
	return s.rdb.ZCard(s.ctx, RoomSSet).Result()
}

func (s *RoomStore) FindClientIDsByRoomID(roomID string) ([]string, error) {
	return s.rdb.SMembers(s.ctx, fmt.Sprintf(RoomClientSetFormat, roomID)).Result()
}

func (s *RoomStore) FindClientsByRoomID(roomID string) ([]*model.Client, error) {
	clientIDs, err := s.FindClientIDsByRoomID(roomID)
	if err != nil {
		return nil, err
	}

	if 0 == len(clientIDs) {
		return []*model.Client{}, nil
	} else {
		return s.Client.FindByIDs(clientIDs)
	}
}

func (s *RoomStore) DeleteClientIDForRoom(room *model.Room, clientID string) error {
	return s.WithLock(room.ID, func() error {
		prevClientCount, err := s.rdb.SCard(s.ctx, fmt.Sprintf(RoomClientSetFormat, room.ID)).Result()
		if err != nil {
			return err
		}

		err = s.rdb.SRem(s.ctx, fmt.Sprintf(RoomClientSetFormat, room.ID), clientID).Err()
		if err != nil {
			return err
		}

		clientCount, err := s.rdb.SCard(s.ctx, fmt.Sprintf(RoomClientSetFormat, room.ID)).Result()
		if err != nil {
			return err
		}

		room.ClientCount = int(clientCount)

		if prevClientCount == 4 && clientCount == 3 {
			room.AvailableAt = time.Now()
		} else if clientCount == 1 {
			room.AloneAt = time.Now()
		}

		if 0 == room.ClientCount {
			err := s.rdb.Del(s.ctx, RoomPrefix+room.ID).Err()
			if err != nil {
				return err
			}

			err = s.rdb.ZRem(s.ctx, fmt.Sprintf(RoomSSet), room.ID).Err()
			if err != nil {
				return err
			}
		} else {
			err := s.rdb.Set(s.ctx, RoomPrefix+room.ID, s.Marshal(room), 0).Err()
			if err != nil {
				return err
			}
		}

		return nil
	})
}

func (s *RoomStore) AddClientIDForRoom(room *model.Room, clientID string) error {
	return s.WithLock(room.ID, func() error {
		err := s.rdb.SAdd(s.ctx, fmt.Sprintf(RoomClientSetFormat, room.ID), clientID).Err()
		if err != nil {
			return err
		}

		clientCount, err := s.rdb.SCard(s.ctx, fmt.Sprintf(RoomClientSetFormat, room.ID)).Result()
		if err != nil {
			return err
		}

		room.ClientCount = int(clientCount)

		if clientCount == 1 {
			room.AloneAt = time.Now()
		}

		return s.rdb.Set(s.ctx, RoomPrefix+room.ID, s.Marshal(room), 0).Err()
	})
}
