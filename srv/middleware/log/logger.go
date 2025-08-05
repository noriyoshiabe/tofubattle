package log

import (
	"log/slog"
	"os"
)

var logger *slog.Logger

func init() {
	level := slog.LevelInfo
	if os.Getenv("DEBUG") == "1" {
		level = slog.LevelDebug
	}

	if os.Getenv("GCP_LOGGING") == "1" {
		logger = slog.New(
			slog.NewJSONHandler(
				os.Stdout, &slog.HandlerOptions{
					Level: level,
					ReplaceAttr: func(_ []string, attr slog.Attr) slog.Attr {
						switch {
						case attr.Key == slog.MessageKey:
							return slog.String("message", attr.Value.String())
						case attr.Key == slog.LevelKey:
							if attr.Value.String() == slog.LevelWarn.String() {
								return slog.String("severity", "WARNING")
							} else {
								return slog.String("severity", attr.Value.String())
							}
						}
						return attr
					},
				},
			),
		)
	} else {
		logger = slog.Default()
		slog.SetLogLoggerLevel(level)
	}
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
