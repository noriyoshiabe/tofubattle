package model

import (
	"encoding/json"
	"time"
)

type Message struct {
	Type   string `json:"type"`
	RoomID string `json:"room_id"`
	From   string `json:"from"`
	To     string `json:"to"`

	UserInfo   map[string]interface{} `json:"user_info"`
	StageID    int                    `json:"stage_id"`
	ClientTime int64                  `json:"client_time"`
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

func TimeResponse(msg *Message) string {
	res := make(map[string]interface{})
	res["type"] = "time"
	res["client_time"] = msg.ClientTime
	res["server_time"] = time.Now().UnixMilli()
	data, _ := json.Marshal(&res)
	return string(data)
}
