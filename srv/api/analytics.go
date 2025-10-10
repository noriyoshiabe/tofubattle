package api

import (
	"encoding/json"
	"net/http"
	"os"
	"time"

	"tofu/middleware/log"
	"tofu/middleware/pubsub"
	"tofu/util"
)

type AnalyticsInfo struct {
	Event    string                 `json:"event"`
	DeviceID string                 `json:"device_id"`
	URL      string                 `json:"url"`
	Extra    map[string]interface{} `json:"extra"`
}

type AnalyticsLog struct {
	Timestamp int64                  `json:"timestamp"`
	Event     string                 `json:"event"`
	DeviceID  string                 `json:"device_id"`
	URL       string                 `json:"url"`
	Extra     map[string]interface{} `json:"extra"`
	IPAddress string                 `json:"ip_address"`
	UserAgent string                 `json:"user_agent"`
}

var recordAnalyticsLog = os.Getenv("ANALYTICS_LOG_ENABLED") == "1"
var analyticsLogTopicID = os.Getenv("ANALYTICS_LOG_TOPIC_ID")

func (h *apiHandler) Analytics(w http.ResponseWriter, r *http.Request) {
	if recordAnalyticsLog {
		decoder := json.NewDecoder(r.Body)

		var analyticsInfo AnalyticsInfo
		err := decoder.Decode(&analyticsInfo)
		if err != nil {
			w.WriteHeader(http.StatusBadRequest)
			return
		}

		analyticsLog := &AnalyticsLog{
			Timestamp: time.Now().UnixMicro(),
			Event:     analyticsInfo.Event,
			DeviceID:  analyticsInfo.DeviceID,
			URL:       analyticsInfo.URL,
			Extra:     analyticsInfo.Extra,
			IPAddress: util.RemoteAddr(r),
			UserAgent: r.Header.Get("User-Agent"),
		}

		err = pubsub.Publish(analyticsLogTopicID, &analyticsLog)
		if err != nil {
			log.Warn("pubsub.Publish() failed.", "err", err)
		}
	}
}
