package model

import (
	"encoding/json"
	"io"
	"strings"
	"time"

	"tofu/util"
)

type Message struct {
	Type string
	From string
	Raw  string
}

type IdentifyMessage struct {
	Type     string   `json:"type"`
	From     string   `json:"from"`
	DeviceID string   `json:"device_id"`
	UserInfo UserInfo `json:"user_info"`
}

type TimeMessage struct {
	Type       string `json:"type"`
	From       string `json:"from"`
	ClientTime int64  `json:"client_time"`
}

type EnterMessage struct {
	Type     string `json:"type"`
	From     string `json:"from"`
	RoomID   string `json:"room_id"`
	StageID  string `json:"stage_id"`
	Matching bool   `json:"matching"`
}

type UserInfoMessage struct {
	Type     string   `json:"type"`
	From     string   `json:"from"`
	UserInfo UserInfo `json:"user_info"`
}

type RelayMessage struct {
	Type   string `json:"type"`
	From   string `json:"from"`
	RoomID string `json:"room_id"`
	To     string `json:"to"`
}

type MatchMessage struct {
	Type    string `json:"type"`
	From    string `json:"from"`
	StageID string `json:"stage_id"`
}

type DisposeMessage struct {
	Type   string  `json:"type"`
	Client *Client `json:"client"`
}

func ParseMessage(raw string) (*Message, error) {
	var msg Message

	r := strings.NewReader(raw)
	decoder := json.NewDecoder(r)
	nest := 0

	for {
		token, err := decoder.Token()
		if err != nil {
			if err == io.EOF {
				break
			}
			return nil, err
		}

		switch v := token.(type) {
		case json.Delim:
			switch v {
			case '{', '[':
				nest++
			case '}', ']':
				nest--
			}
		case string:
			switch v {
			case "type":
				if nest == 1 {
					t, _ := decoder.Token()
					msg.Type, _ = t.(string)
				}
			case "from":
				if nest == 1 {
					t, _ := decoder.Token()
					msg.From, _ = t.(string)
				}
			}
		}
	}

	msg.Raw = raw

	return &msg, nil
}

func (m *Message) IsValid() bool {
	return m.Type != "" && m.From != ""
}

func (m *Message) IdentifyMessage() *IdentifyMessage {
	var msg IdentifyMessage
	_ = json.Unmarshal([]byte(m.Raw), &msg)
	return &msg
}

func (m *Message) TimeMessage() *TimeMessage {
	var msg TimeMessage
	_ = json.Unmarshal([]byte(m.Raw), &msg)
	return &msg
}

func (m *Message) EnterMessage() *EnterMessage {
	var msg EnterMessage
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

func (m *Message) MatchMessage() *MatchMessage {
	var msg MatchMessage
	_ = json.Unmarshal([]byte(m.Raw), &msg)
	return &msg
}

func (m *Message) DisposeMessage() *DisposeMessage {
	var msg DisposeMessage
	_ = json.Unmarshal([]byte(m.Raw), &msg)
	return &msg
}

func RoomResponse(room *Room, clients []*Client) string {
	roomInfo := make(map[string]interface{})
	roomInfo["id"] = room.ID
	roomInfo["stage_id"] = room.StageID

	roomInfo["clients"] = util.Map(clients, func(client *Client) map[string]interface{} {
		return RoomResponseClient(client)
	})

	res := make(map[string]interface{})
	res["type"] = "room"
	res["room"] = roomInfo

	data, _ := json.Marshal(&res)
	return string(data)
}

func RoomResponseClient(client *Client) map[string]interface{} {
	res := make(map[string]interface{})
	res["id"] = client.ID
	res["user_info"] = client.UserInfo
	return res
}

func TimeResponse(msg *TimeMessage) string {
	res := make(map[string]interface{})
	res["type"] = "time"
	res["client_time"] = msg.ClientTime
	res["server_time"] = time.Now().UnixMilli()
	data, _ := json.Marshal(&res)
	return string(data)
}

func MatchResponse(roomID string) string {
	res := make(map[string]interface{})
	res["type"] = "match"
	res["room_id"] = roomID
	data, _ := json.Marshal(&res)
	return string(data)
}

func MatchWaitingResponse() string {
	res := make(map[string]interface{})
	res["type"] = "match_waiting"
	data, _ := json.Marshal(&res)
	return string(data)
}

func MatchFinishResponse() string {
	res := make(map[string]interface{})
	res["type"] = "match_finish"
	data, _ := json.Marshal(&res)
	return string(data)
}

func NoVacancyResponse() string {
	res := make(map[string]interface{})
	res["type"] = "no_vacancy"
	data, _ := json.Marshal(&res)
	return string(data)
}

func ForbiddenResponse() string {
	res := make(map[string]interface{})
	res["type"] = "forbidden"
	data, _ := json.Marshal(&res)
	return string(data)
}

func PingResponse() string {
	res := make(map[string]interface{})
	res["type"] = "pong"
	data, _ := json.Marshal(&res)
	return string(data)
}

func DisposeMessageToOtherServer(client *Client) string {
	res := make(map[string]interface{})
	res["type"] = "dispose"
	res["client"] = client
	data, _ := json.Marshal(&res)
	return string(data)
}
