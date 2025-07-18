package ws

import (
	"tofu/model"
)

func (h *wsHandler) Leave(client *model.Client, message *model.Message) {
	room := client.Room

	client.Room.Leave(client)

	if room != nil {
		h.AfterLeave(room)
	}
}
