package model

import (
	"encoding/json"
	"fmt"
	"gopkg.in/yaml.v3"
	"os"
)

var config *Config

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

func ConfigInstance() *Config {
	return config
}

func LoadConfig() error {
	config = &Config{}

	file, err := os.ReadFile("./config.yaml")
	if err != nil {
		err = fmt.Errorf("os.ReadFile() failed. err=%w", err)
		goto Reset
	}

	err = yaml.Unmarshal(file, config)
	if err != nil {
		err = fmt.Errorf("yaml.Unmarshal() failed. err=%w", err)
		goto Reset
	}

	return nil

Reset:
	config.Reset()
	return err
}

func (c *Config) Save() error {
	file, err := os.Create("./config.yaml")
	if err != nil {
		return fmt.Errorf("os.Create() failed. err=%w", err)
	}
	defer file.Close()

	encoder := yaml.NewEncoder(file)
	encoder.SetIndent(2)

	err = encoder.Encode(c)
	if err != nil {
		return fmt.Errorf("encoder.Encode() failed. err=%w", err)
	}

	return nil
}

func (c *Config) Reset() {
	c.Player.Speed.Default = 50
	c.Player.Speed.Down = 20
	c.Player.Speed.Up = 70
	c.Shot.Speed.Default = 50
	c.Shot.Speed.Down = 10
	c.Shot.Speed.Up = 70
	c.AutoFire.Enable = true
	c.AutoFire.Interval = 125
	c.AutoRecovery.Enable = false
	c.AutoRecovery.Interval = 200
}

func (c *Config) ToMessage() string {
	m := make(map[string]interface{})
	m["type"] = "config"
	m["config"] = c
	data, _ := json.Marshal(&m)
	return string(data)
}
