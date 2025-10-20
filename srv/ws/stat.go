package ws

import (
	"fmt"
	"net"
	"net/http"
	"sync"
)

type stat struct {
	connectionCount int
	mu              sync.Mutex
}

func (s *stat) incrementConnectionCount() {
	s.mu.Lock()
	s.connectionCount++
	s.mu.Unlock()
}

func (s *stat) decrementConnectionCount() {
	s.mu.Lock()
	s.connectionCount--
	s.mu.Unlock()
}

func (s *stat) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	host, _, _ := net.SplitHostPort(r.RemoteAddr)
	ip := net.ParseIP(host)
	if ip == nil || !ip.IsLoopback() {
		w.WriteHeader(http.StatusForbidden)
		fmt.Fprintf(w, "Forbidden.\n")
		return
	}

	s.mu.Lock()
	connectionCount := s.connectionCount
	s.mu.Unlock()

	fmt.Fprintf(w, "ConnectionCount: %d\n", connectionCount)
}
