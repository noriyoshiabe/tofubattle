package ws

import (
	"tofu/model"
)

func (h *wsHandler) Leave(client *model.Client, message *model.Message) {
	client.Room.Leave(client)
}
