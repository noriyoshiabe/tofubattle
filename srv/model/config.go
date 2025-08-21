package model

import (
	"encoding/json"
)

type Config struct {
	Player struct {
		Speed struct {
			Default int `json:"default"`
			Down    int `json:"down"`
			Up      int `json:"up"`
		} `json:"speed"`
	} `json:"player"`

	Shot struct {
		Speed struct {
			Default int `json:"default"`
			Down    int `json:"down"`
			Up      int `json:"up"`
		} `json:"speed"`
	} `json:"shot"`

	AutoFire struct {
		Interval int `json:"interval"`
	} `json:"autoFire"`

	AutoRecovery struct {
		Interval int `json:"interval"`
	} `json:"autoRecovery"`

	MovingCycle struct {
		Knife int `json:"knife"`
	} `json:"movingCycle"`
}

func NewConfig() *Config {
	c := &Config{}
	c.Reset()
	return c
}

func (c *Config) Reset() {
	c.Player.Speed.Default = 50
	c.Player.Speed.Down = 20
	c.Player.Speed.Up = 70
	c.Shot.Speed.Default = 50
	c.Shot.Speed.Down = 10
	c.Shot.Speed.Up = 70
	c.AutoFire.Interval = 125
	c.AutoRecovery.Interval = 200
	c.MovingCycle.Knife = 8000
}

func (c *Config) ToMessage() string {
	m := make(map[string]interface{})
	m["type"] = "config"
	m["config"] = c
	data, _ := json.Marshal(&m)
	return string(data)
}
