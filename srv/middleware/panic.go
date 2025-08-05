package middleware

import (
	"fmt"
	"net/http"
	"os"
	"runtime"

	"tofu/middleware/log"
)

func PanicHTTP(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			err := recover()
			if err != nil {
				stack := make([]byte, 64<<10)
				stack = stack[:runtime.Stack(stack, false)]

				if os.Getenv("GCP_LOGGING") == "1" {
					log.Error(fmt.Sprintf("%v", err), "stack_trace", string(stack))
				} else {
					log.Error(fmt.Sprintf("%v\n%s", err, string(stack)))
				}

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

				if os.Getenv("GCP_LOGGING") == "1" {
					log.Error(fmt.Sprintf("%v", err), "stack_trace", string(stack))
				} else {
					log.Error(fmt.Sprintf("%v\n%s", err, stack))
				}
			}
		}()

		next.ServeHTTP(w, r)
	})
}
