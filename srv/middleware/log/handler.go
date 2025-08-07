package log

import (
	"context"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"cloud.google.com/go/logging"
)

type Handler struct {
	level slog.Leveler
}

func NewHandler(level slog.Level) *Handler {
	return &Handler{level: level}
}

func (h *Handler) Enabled(ctx context.Context, level slog.Level) bool {
	return level >= h.level.Level()
}

func (h *Handler) Handle(ctx context.Context, r slog.Record) error {
	if gcpLogger != nil {
		return h.handleGCPLogging(ctx, r)
	} else {
		return h.handleTextLogging(ctx, r)
	}
}

func (h *Handler) WithGroup(name string) slog.Handler {
	panic("WithGroup not implemented.")
}

func (h *Handler) WithAttrs(attrs []slog.Attr) slog.Handler {
	panic("WithAttrs not implemented.")
}

func (h *Handler) handleGCPLogging(ctx context.Context, r slog.Record) error {
	var severity string

	if r.Level == slog.LevelWarn {
		severity = "WARNING"
	} else {
		severity = r.Level.String()
	}

	payload := make(map[string]interface{})

	payload["message"] = r.Message

	r.Attrs(func(attr slog.Attr) bool {
		payload[attr.Key] = attr.Value.Any()
		return true
	})

	gcpLogger.Log(logging.Entry{
		Timestamp: r.Time,
		Severity:  logging.ParseSeverity(severity),
		Payload:   payload,
	})

	return nil
}

func (h *Handler) handleTextLogging(ctx context.Context, r slog.Record) error {
	parts := make([]string, 0)

	parts = append(parts, r.Time.Format(time.RFC3339))
	parts = append(parts, r.Level.String())
	parts = append(parts, r.Message)

	r.Attrs(func(attr slog.Attr) bool {
		parts = append(parts, fmt.Sprintf("%s=%s", attr.Key, attr.Value.String()))
		return true
	})

	fmt.Println(strings.Join(parts, " "))

	return nil
}
