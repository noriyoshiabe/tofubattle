package ws

import (
	"tofu/model"
)

func (h *wsHandler) Config(client *model.Client, message *model.Message) bool {
	res := model.ConfigInstance().ToMessage()
	h.SendMessage(client, res)
	return true
}
