package ws

import (
	"os"
	"os/signal"
	"syscall"

	"tofu/middleware/log"
)

func (h *wsHandler) HandleSignal() {
	trap := make(chan os.Signal, 1)
	signal.Notify(trap, syscall.SIGTERM, syscall.SIGHUP, syscall.SIGINT)
	s := <-trap

	log.Info("Receive signal", "signal", s)

	h.inShutdown = true

	h.mu.Lock()

	for _, client := range h.localClients {
		client.Disconnected = true
		client.Conn.Close()
		h.OnDisconnected(client)
	}

	h.mu.Unlock()

	os.Exit(0)
}
