package middleware

import (
	"fmt"
	"net/http"
	"runtime"
	"strings"

	"tofu/middleware/log"
)

func PanicHTTP(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			err := recover()
			if err != nil {
				stack := make([]byte, 64<<10)
				stack = stack[:runtime.Stack(stack, false)]

				log.Error(fmt.Sprintf("%v\n%s", err, omitFirstFrame(stack)))

				w.WriteHeader(http.StatusInternalServerError)
				w.Write([]byte(`{"error": "InternalServerError"}`))
			}
		}()

		next.ServeHTTP(w, r)
	})
}

func PanicWS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			err := recover()
			if err != nil {
				stack := make([]byte, 64<<10)
				stack = stack[:runtime.Stack(stack, false)]

				log.Error(fmt.Sprintf("%v\n%s", err, omitFirstFrame(stack)))
			}
		}()

		next.ServeHTTP(w, r)
	})
}

func omitFirstFrame(stack []byte) string {
	lines := strings.Split(string(stack), "\n")
	return strings.Join(append(lines[0:1], lines[3:]...), "\n")
}
