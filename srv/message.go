package main

import (
	"encoding/json"
)

type Message struct {
	Type   string `json:"type"`
	RoomID string `json:"room_id"`
	From   string `json:"from"`
	To     string `json:"to"`

	UserInfo map[string]interface{} `json:"user_info"`
}

func ParseMessage(raw string) (*Message, error) {
	var ret Message
	err := json.Unmarshal([]byte(raw), &ret)
	if err != nil {
		return nil, err
	}
	return &ret, err
}

func (m *Message) IsValid() bool {
	return m.From != "" || m.Type != "" || m.RoomID != ""
}
