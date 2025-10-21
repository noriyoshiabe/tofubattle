package middleware

import (
	"net/http"
)

func RedirectToHTTPS() http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		u := r.URL
		u.Host = r.Host
		u.Scheme = "https"

		http.Redirect(w, r, u.String(), http.StatusMovedPermanently)
	})
}
