package log

import (
	"context"
	"fmt"
	"log/slog"
	"net/http"
	"os"
	"time"

	"cloud.google.com/go/logging"
)

var logger *slog.Logger
var gcpLogger *logging.Logger

func init() {
	level := slog.LevelInfo
	if os.Getenv("DEBUG") == "1" {
		level = slog.LevelDebug
	}

	if os.Getenv("GCP_LOGGING") == "1" {
		client, _ := logging.NewClient(context.Background(), logging.DetectProjectID)
		if client != nil {
			gcpLogger = client.Logger("tofu-web", logging.CommonLabels(map[string]string{"role": "web"}))
		}
	}

	logger = slog.New(NewHandler(level))
}

func Debug(msg string, args ...any) {
	logger.Debug(msg, args...)
}

func Info(msg string, args ...any) {
	logger.Info(msg, args...)
}

func Warn(msg string, args ...any) {
	logger.Warn(msg, args...)
}

func Error(msg string, args ...any) {
	logger.Error(msg, args...)
}

func HTTP(r *http.Request, statusCode int, responseSize int, remoteAddr string, requested time.Time) {
	latency := time.Since(requested)

	if gcpLogger == nil {
		scheme := "http"
		if r.TLS != nil {
			scheme = "https"
		}
		url := fmt.Sprintf("%s://%s%s", scheme, r.Host, r.RequestURI)

		userAgent := r.Header.Get("User-Agent")

		logger.Info(fmt.Sprintf("%s %d %d B %s %s %s %s", r.Method, statusCode, responseSize, latency.String(), url, remoteAddr, userAgent))
	} else {
		httpRequest := &logging.HTTPRequest{
			Request:      r,
			Status:       statusCode,
			ResponseSize: int64(responseSize),
			Latency:      latency,
			RemoteIP:     remoteAddr,
		}

		var severity string
		if 500 <= statusCode {
			severity = "ERROR"
		} else if 400 <= statusCode {
			severity = "WARNING"
		} else {
			severity = "INFO"
		}

		gcpLogger.Log(logging.Entry{
			Timestamp:   requested,
			Severity:    logging.ParseSeverity(severity),
			HTTPRequest: httpRequest,
		})
	}
}
