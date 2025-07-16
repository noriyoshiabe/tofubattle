package model

import (
	"encoding/json"
	"time"
)

type Message struct {
	Type string `json:"type"`
	From string `json:"from"`
	Raw  string `json:"-"`
}

type EnterMessage struct {
	Type     string                 `json:"type"`
	From     string                 `json:"from"`
	RoomID   string                 `json:"room_id"`
	StageID  int                    `json:"stage_id"`
	UserInfo map[string]interface{} `json:"user_info"`
}

type TimeMessage struct {
	Type       string `json:"type"`
	From       string `json:"from"`
	ClientTime int64  `json:"client_time"`
	ServerTime int64  `json:"server_time"`
}

type UserInfoMessage struct {
	Type     string                 `json:"type"`
	From     string                 `json:"from"`
	UserInfo map[string]interface{} `json:"user_info"`
}

type RelayMessage struct {
	Type string `json:"type"`
	From string `json:"from"`
	To   string `json:"to"`
}

func ParseMessage(raw string) (*Message, error) {
	var msg Message
	err := json.Unmarshal([]byte(raw), &msg)
	if err != nil {
		return nil, err
	}

	msg.Raw = raw
	return &msg, nil
}

func (m *Message) IsValid() bool {
	return m.Type != "" || m.From != ""
}

func (m *Message) EnterMessage() *EnterMessage {
	var msg EnterMessage
	_ = json.Unmarshal([]byte(m.Raw), &msg)
	return &msg
}

func (m *Message) TimeMessage() *TimeMessage {
	var msg TimeMessage
	_ = json.Unmarshal([]byte(m.Raw), &msg)
	return &msg
}

func (m *Message) UserInfoMessage() *UserInfoMessage {
	var msg UserInfoMessage
	_ = json.Unmarshal([]byte(m.Raw), &msg)
	return &msg
}

func (m *Message) RelayMessage() *RelayMessage {
	var msg RelayMessage
	_ = json.Unmarshal([]byte(m.Raw), &msg)
	return &msg
}

func RoomResponse(room *Room) string {
	clientIDs := room.AllClientIDs()

	roomInfo := make(map[string]interface{})
	roomInfo["id"] = room.ID
	roomInfo["stage_id"] = room.StageID
	roomInfo["client_ids"] = clientIDs

	res := make(map[string]interface{})
	res["type"] = "room"
	res["room"] = roomInfo

	data, _ := json.Marshal(&res)
	return string(data)
}

func TimeResponse(msg *TimeMessage) string {
	res := make(map[string]interface{})
	res["type"] = "time"
	res["client_time"] = msg.ClientTime
	res["server_time"] = time.Now().UnixMilli()
	data, _ := json.Marshal(&res)
	return string(data)
}
