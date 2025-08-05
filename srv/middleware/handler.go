package middleware

import (
	"fmt"
	"runtime"

	"tofu/middleware/log"

	"github.com/redis/go-redis/v9"
)

type Handler struct {
}

func (h *Handler) Trace(f string, args ...interface{}) {
	_, file, line, _ := runtime.Caller(1)
	log.Info(fmt.Sprintf("[TRACE] %s", fmt.Sprintf(f, args)), "file", file, "line", line)
}

func (h *Handler) TraceStoreError(err error) {
	if err != nil && err != redis.Nil {
		_, file, line, _ := runtime.Caller(1)
		log.Error(fmt.Sprintf("[STORE_ERROR] %v", err), "file", file, "line", line)
	}
}
