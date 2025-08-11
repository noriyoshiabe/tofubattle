package ws

import (
	"tofu/model"
)

func (h *wsHandler) Ping(client *model.Client, message *model.Message) bool {
	h.SendMessage(client, model.PingResponse())
	return true
}
