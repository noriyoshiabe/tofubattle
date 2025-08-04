package middleware

import (
	"fmt"
	"net/http"
	"os"
	"time"

	"tofu/middleware/log"
	"tofu/middleware/pubsub"
	"tofu/util"
)

type AccessLog struct {
	Timestamp  int64  `json:"timestamp"`
	Method     string `json:"method"`
	StatusCode int    `json:"status_code"`
	RequestURI string `json:"request_uri"`
	IPAddress  string `json:"ip_address"`
	UserAgent  string `json:"user_agent"`
}

var recordAccessLog = os.Getenv("ACCESS_LOG_ENABLED") == "1"
var accessLogTopicID = os.Getenv("ACCESS_LOG_TOPIC_ID")

func Logging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ww := &responseWriterWrapper{ResponseWriter: w, statusCode: http.StatusOK}

		requested := time.Now()

		next.ServeHTTP(ww, r)

		remoteAddr := util.RemoteAddr(r)
		userAgent := r.Header.Get("User-Agent")

		log.Info(fmt.Sprintf("%s %d %s %s %s", r.Method, ww.statusCode, r.RequestURI, remoteAddr, userAgent))

		if recordAccessLog {
			err := pubsub.Publish(accessLogTopicID, &AccessLog{
				Timestamp:  requested.UnixMicro(),
				Method:     r.Method,
				StatusCode: ww.statusCode,
				RequestURI: r.RequestURI,
				IPAddress:  remoteAddr,
				UserAgent:  userAgent,
			})

			if err != nil {
				log.Warn("pubsub.Publish() failed.", "err", err)
			}
		}
	})
}

type responseWriterWrapper struct {
	http.ResponseWriter
	statusCode int
}

func (w *responseWriterWrapper) WriteHeader(statusCode int) {
	w.statusCode = statusCode
	w.ResponseWriter.WriteHeader(statusCode)
}
