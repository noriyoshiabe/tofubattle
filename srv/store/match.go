package store

import (
	"fmt"
	"time"

	"tofu/model"
)

type MatchStore struct {
	*Store
}

const MatchLock = "nx:match"
const Reception = "reception"
const MatchStageSet = "set:match:stage"
const MatchStageRoomSSetFormat = "sset:match:stage:%s:room"

func (s *MatchStore) WithLock(fn func() error) error {
	err := s.rdb.SetNX(s.ctx, MatchLock, "lock", 5*time.Second).Err()
	if err != nil {
		return err
	}

	err = fn()
	if err != nil {
		return err
	}

	return s.rdb.Del(s.ctx, MatchLock).Err()
}

func (s *MatchStore) Reception() (map[string]string, error) {
	return s.rdb.HGetAll(s.ctx, Reception).Result()
}

func (s *MatchStore) ReceptionStageIDs() ([]string, error) {
	return s.rdb.HKeys(s.ctx, Reception).Result()
}

func (s *MatchStore) ReceptionClientIDForStageID(stageID string) (string, error) {
	reception, err := s.Reception()
	if err != nil {
		return "", nil
	}
	clientID, _ := reception[stageID]
	return clientID, nil
}

func (s *MatchStore) UpsertRoomIDForStageID(stageID string, room *model.Room) error {
	err := s.rdb.ZAdd(s.ctx, fmt.Sprintf(MatchStageRoomSSetFormat, stageID), s.Z(room.ID, float64(room.ClientCount))).Err()
	if err != nil {
		return err
	}
	return s.rdb.SAdd(s.ctx, MatchStageSet, stageID).Err()
}

func (s *MatchStore) SetClientIDToReception(stageID string, clientID string) error {
	return s.rdb.HSet(s.ctx, Reception, stageID, clientID).Err()
}

func (s *MatchStore) DeleteClientIDFromReception(stageID string) error {
	return s.rdb.HDel(s.ctx, Reception, stageID).Err()
}

func (s *MatchStore) RoomIDsForStageByPagination(stageID string, page int, per int) ([]string, error) {
	from := (page - 1) * per
	to := from + (per - 1)
	return s.rdb.ZRange(s.ctx, fmt.Sprintf(MatchStageRoomSSetFormat, stageID), int64(from), int64(to)).Result()
}

func (s *MatchStore) RoomCountForStage(stageID string) (int64, error) {
	return s.rdb.ZCard(s.ctx, fmt.Sprintf(MatchStageRoomSSetFormat, stageID)).Result()
}

func (s *MatchStore) RoomIDsForStageIDByLeastClientCount(stageID string, pageSize int, callback func(roomID string, clientCount int) error) error {
	from := int64(0)
	to := int64(pageSize - 1)

	for {
		roomIDScores, err := s.rdb.ZRangeWithScores(s.ctx, fmt.Sprintf(MatchStageRoomSSetFormat, stageID), from, to).Result()
		if err != nil {
			return err
		}

		if 0 == len(roomIDScores) {
			break
		}

		for _, roomIDScore := range roomIDScores {
			err := callback(roomIDScore.Member.(string), int(roomIDScore.Score))
			if err == BreakIteration {
				return nil
			} else if err != nil {
				return err
			}
		}

		from += 10
		to += 10
	}

	return nil
}

func (s *MatchStore) DeleteRoomIDForStageID(stageID string, roomID string) error {
	err := s.rdb.ZRem(s.ctx, fmt.Sprintf(MatchStageRoomSSetFormat, stageID), roomID).Err()
	if err != nil {
		return err
	}

	count, err := s.rdb.ZCard(s.ctx, fmt.Sprintf(MatchStageRoomSSetFormat, stageID)).Result()
	if err != nil {
		return err
	}

	if 0 == count {
		err = s.rdb.SRem(s.ctx, MatchStageSet, stageID).Err()
		if err != nil {
			return err
		}
	}

	return nil
}

func (s *MatchStore) StageIDsForMatchRoom() ([]string, error) {
	return s.rdb.SMembers(s.ctx, MatchStageSet).Result()
}
