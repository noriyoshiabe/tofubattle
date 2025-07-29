package util

import (
	"net"
	"net/http"
	"strings"
)

func RemoteAddr(r *http.Request) string {
	xForwardedFor := r.Header.Get("X-Forwarded-For")
	if "" == xForwardedFor {
		addr, _, _ := net.SplitHostPort(r.RemoteAddr)
		return addr
	} else {
		return strings.TrimSpace(strings.Split(xForwardedFor, ",")[0])
	}
}
