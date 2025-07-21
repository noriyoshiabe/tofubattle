package admin

import (
	"fmt"
	"runtime"

	"tofu/middleware/log"

	"github.com/redis/go-redis/v9"
)

func (h *adminHandler) Trace(f string, args ...interface{}) {
	_, file, line, _ := runtime.Caller(1)
	log.Info("[TRACE]", "file", file, "line", line, "msg", fmt.Sprintf(f, args))
}

func (h *adminHandler) TraceStoreError(err error) {
	if err != nil && err != redis.Nil {
		_, file, line, _ := runtime.Caller(1)
		log.Error("[STORE_ERROR]", "file", file, "line", line, "err", err)
	}
}
