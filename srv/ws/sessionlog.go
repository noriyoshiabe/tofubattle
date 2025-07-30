package ws

import (
	"os"
	"time"

	"tofu/middleware/log"
	"tofu/middleware/pubsub"
	"tofu/model"
)

type SessionLog struct {
	Timestamp int64       `json:"timestamp"`
	Event     string      `json:"event"`
	DeviceID  string      `json:"device_id"`
	Nickname  interface{} `json:"nickname"`
	RoomID    *string     `json:"room_id"`
	StageID   *string     `json:"stage_id"`
	IsMatch   *bool       `json:"is_match"`
	IPAddress string      `json:"ip_address"`
	UserAgent string      `json:"user_agent"`
}

const (
	SessionEventConnect    = "CONNECT"
	SessionEventDisconnect = "DISCONNECT"
	SessionEventEnter      = "ENTER"
	SessionEventLeave      = "LEAVE"
)

var recordSessionLog = os.Getenv("SESSION_LOG_ENABLED") == "1"
var sessionLogTopicID = os.Getenv("SESSION_LOG_TOPIC_ID")

func (h *wsHandler) SessionLog(event string, client *model.Client, room *model.Room) {
	if recordSessionLog {
		sessionLog := &SessionLog{
			Timestamp: time.Now().Unix(),
			Event:     event,
			DeviceID:  client.DeviceID,
			Nickname:  client.UserInfo["nickname"],
			IPAddress: client.IPAddress,
			UserAgent: client.UserAgent,
		}

		if room != nil {
			sessionLog.RoomID = &room.ID
			sessionLog.StageID = &room.StageID
			sessionLog.IsMatch = &room.Matching
		}

		err := pubsub.Publish(sessionLogTopicID, &sessionLog)
		if err != nil {
			log.Warn("pubsub.Publish() failed.", "err", err)
		}
	}
}
