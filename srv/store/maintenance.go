package store

import (
	"github.com/redis/go-redis/v9"
)

type MaintenanceStore struct {
	*Store
}

const Maintenance = "maintenance"

func (s *MaintenanceStore) IsMaintenance() (bool, error) {
	isMaintenace, err := s.rdb.Get(s.ctx, Maintenance).Int()
	if err != nil && err != redis.Nil {
		return false, err
	}
	return isMaintenace == 1, nil
}

func (s *MaintenanceStore) MaintenanceOn() error {
	return s.rdb.Set(s.ctx, Maintenance, "1", 0).Err()
}

func (s *MaintenanceStore) MaintenanceOff() error {
	return s.rdb.Set(s.ctx, Maintenance, "0", 0).Err()
}
