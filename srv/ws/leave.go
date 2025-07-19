package ws

import (
	"tofu/model"
)

func (h *wsHandler) Leave(client *model.Client, message *model.Message) bool {
	if client.Room != nil {
		room := client.Room
		client.Room.Leave(client)
		h.AfterLeave(room)
	}
	return true
}
