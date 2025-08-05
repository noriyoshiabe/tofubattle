package middleware

import (
	"encoding/json"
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

		logHttpRequest(r.Method, ww.statusCode, ww.size, r.RequestURI, remoteAddr, userAgent, requested)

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

func logHttpRequest(requestMethod string, statusCode, responseSize int, requestURI, remoteAddr, userAgent string, requested time.Time) {
	latency := time.Since(requested).String()

	if os.Getenv("GCP_LOGGING") == "1" {
		httpRequest := map[string]interface{}{
			"severity": "INFO",
			"httpRequest": map[string]interface{}{
				"requestMethod": requestMethod,
				"requestUrl":    requestURI,
				"status":        statusCode,
				"responseSize":  fmt.Sprintf("%d", responseSize),
				"userAgent":     userAgent,
				"remoteIp":      remoteAddr,
				"latency":       latency,
			},
		}

		bytes, _ := json.Marshal(httpRequest)
		fmt.Fprintln(os.Stdout, string(bytes))
	} else {
		log.Info(fmt.Sprintf("%s %d %d B %s %s %s %s", requestMethod, statusCode, responseSize, latency, requestURI, remoteAddr, userAgent))
	}
}

type responseWriterWrapper struct {
	http.ResponseWriter
	statusCode int
	size       int
}

func (w *responseWriterWrapper) WriteHeader(statusCode int) {
	w.statusCode = statusCode
	w.ResponseWriter.WriteHeader(statusCode)
}

func (w *responseWriterWrapper) Write(data []byte) (int, error) {
	written, err := w.ResponseWriter.Write(data)
	w.size += written
	return written, err
}
