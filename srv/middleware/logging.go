package middleware

import (
	"fmt"
	"net/http"

	"tofu/middleware/log"
	"tofu/util"
)

func Logging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ww := &responseWriterWrapper{ResponseWriter: w, statusCode: http.StatusOK}
		next.ServeHTTP(ww, r)
		log.Info(fmt.Sprintf("%s %d %s %s %s", r.Method, ww.statusCode, r.RequestURI, util.RemoteAddr(r), r.Header.Get("User-Agent")))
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
