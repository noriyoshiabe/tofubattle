package middleware

import (
	"net/http"
	"time"

	"tofu/middleware/log"
	"tofu/util"
)

func Logging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ww := &responseWriterWrapper{ResponseWriter: w, statusCode: http.StatusOK}

		requested := time.Now()

		next.ServeHTTP(ww, r)

		remoteAddr := util.RemoteAddr(r)
		log.HTTP(r, ww.statusCode, ww.size, remoteAddr, requested)
	})
}

func LoggingWS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		requested := time.Now()

		next.ServeHTTP(w, r)

		remoteAddr := util.RemoteAddr(r)
		log.HTTP(r, -1, -1, remoteAddr, requested)
	})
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
