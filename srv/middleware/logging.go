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

		logHttpRequest(r, ww.statusCode, ww.size, remoteAddr, userAgent, requested)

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

func logHttpRequest(r *http.Request, statusCode, responseSize int, remoteAddr, userAgent string, requested time.Time) {
	duration := time.Since(requested)

	milliseconds := duration.Nanoseconds() / 1e6
	latency := fmt.Sprintf("%fs", float64(milliseconds)/1000)

	scheme := "http"
	if r.TLS != nil {
		scheme = "https"
	}

	if os.Getenv("GCP_LOGGING") == "1" {
		httpRequest := map[string]interface{}{
			"requestMethod":                  r.Method,
			"requestUrl":                     fmt.Sprintf("%s://%s%s", scheme, r.Host, r.RequestURI),
			"requestSize":                    "0",
			"status":                         statusCode,
			"responseSize":                   fmt.Sprintf("%d", responseSize),
			"userAgent":                      userAgent,
			"remoteIp":                       remoteAddr,
			"serverIp":                       "127.0.0.1",
			"latency":                        latency,
			"referer":                        r.Referer(),
			"cacheLookup":                    false,
			"cacheHit":                       false,
			"cacheValidatedWithOriginServer": false,
			"cacheFillBytes":                 "0",
			"protocol":                       "HTTP/1.1",
		}

		log.Info(fmt.Sprintf("%s %s %d", r.Method, r.RequestURI, statusCode), "httpRequest", httpRequest)
	} else {
		log.Info(fmt.Sprintf("%s %d %d B %s %s %s %s", r.Method, statusCode, responseSize, latency, r.RequestURI, remoteAddr, userAgent))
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
