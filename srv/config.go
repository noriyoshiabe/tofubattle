package main

import (
	"encoding/json"
	"gopkg.in/yaml.v3"
	"os"
)

type Config struct {
	Player struct {
		Speed struct {
			Default int `json:"default" yaml:"Default"`
			Down    int `json:"down" yaml:"Down"`
			Up      int `json:"up" yaml:"Up"`
		} `json:"speed" yaml:"Speed"`
	} `json:"player" yaml:"Player"`

	Shot struct {
		Speed struct {
			Default int `json:"default" yaml:"Default"`
			Down    int `json:"down" yaml:"Down"`
			Up      int `json:"up" yaml:"Up"`
		} `json:"speed" yaml:"Speed"`
	} `json:"shot" yaml:"Shot"`

	AutoFire struct {
		Enable   bool `json:"enable" yaml:"Enable"`
		Interval int  `json:"interval" yaml:"Interval"`
	} `json:"autoFire" yaml:"AutoFire"`

	AutoRecovery struct {
		Enable   bool `json:"enable" yaml:"Enable"`
		Interval int  `json:"interval" yaml:"Interval"`
	} `json:"autoRecovery" yaml:"AutoRecovery"`
}

func (c *Config) Load() {
	file, err := os.ReadFile("./config.yaml")

	if err != nil {
		log.Error("os.ReadFile() failed.", "err", err)
		goto Reset
	}

	err = yaml.Unmarshal(file, c)
	if err != nil {
		log.Error("yaml.Unmarshal() failed.", "err", err)
		goto Reset
	}

	return

Reset:
	c.Reset()
}

func (c *Config) Save() {
	file, err := os.Create("./config.yaml")
	if err != nil {
		log.Error("os.Create() failed.", "err", err)
	}
	defer file.Close()

	encoder := yaml.NewEncoder(file)
	encoder.SetIndent(2)

	err = encoder.Encode(c)
	if err != nil {
		log.Error("encoder.Encode() failed.", "err", err)
	}
}

func (c *Config) Reset() {
	c.Player.Speed.Default = 50
	c.Player.Speed.Down = 25
	c.Player.Speed.Up = 75
	c.Shot.Speed.Default = 50
	c.Shot.Speed.Down = 25
	c.Shot.Speed.Up = 75
	c.AutoFire.Enable = true
	c.AutoFire.Interval = 125
	c.AutoRecovery.Enable = true
	c.AutoRecovery.Interval = 200
}

func (c *Config) ToMessage() string {
	m := make(map[string]interface{})
	m["type"] = "config"
	m["config"] = c
	data, _ := json.Marshal(&m)
	return string(data)
}
