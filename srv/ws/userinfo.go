package ws

import (
	"tofu/model"
)

func (h *wsHandler) UserInfo(client *model.Client, message *model.Message) bool {
	msg := message.UserInfoMessage()
	client.UserInfo = msg.UserInfo
	return true
}
