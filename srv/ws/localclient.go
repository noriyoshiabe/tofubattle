package ws

import (
	"tofu/model"
)

func (h *wsHandler) AddLocalClient(client *model.Client) {
	h.mu.Lock()
	old, _ := h.localClients[client.ID]
	h.localClients[client.ID] = client
	h.mu.Unlock()

	if old != nil {
		old.Disconnected = true
		old.Conn.Close()
	}
}

func (h *wsHandler) DeleteLocalClient(client *model.Client) {
	h.mu.Lock()
	delete(h.localClients, client.ID)
	h.mu.Unlock()
}

func (h *wsHandler) LocalClient(clientID string) *model.Client {
	h.mu.Lock()
	ret, _ := h.localClients[clientID]
	h.mu.Unlock()
	return ret
}
