package ws

import (
	"tofu/model"
)

func (h *wsHandler) AddLocalClient(client *model.Client) bool {
	h.mu.Lock()

	_, exist := h.localClients[client.ID]

	if exist {
		h.mu.Unlock()
		return false
	}

	h.localClients[client.ID] = client

	h.mu.Unlock()
	return true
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
