package middleware

import (
	"net/http"
	"os"
)

func BasicAuth(next http.Handler) http.Handler {
	user := os.Getenv("BASIC_AUTH_USER")
	secret := os.Getenv("BASIC_AUTH_SECRET")

	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		clientUser, clientSecret, ok := r.BasicAuth()

		if ok && clientUser == user && clientSecret == secret {
			next.ServeHTTP(w, r)
		} else {
			w.Header().Add("WWW-Authenticate", `Basic realm="Restricted"`)
			http.Error(w, "Access denied.", http.StatusUnauthorized)
		}
	})
}
