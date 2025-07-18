package ws

import (
	"tofu/model"
)

func (h *wsHandler) Time(client *model.Client, message *model.Message) {
	msg := message.TimeMessage()
	res := model.TimeResponse(msg)
	h.SendMessage(client, res)
}
