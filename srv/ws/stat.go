package ws

import (
	"fmt"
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
	s.mu.Lock()
	connectionCount := s.connectionCount
	s.mu.Unlock()

	fmt.Fprintf(w, "ConnectionCount: %d\n", connectionCount)
}
