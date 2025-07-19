package ws

import (
	"tofu/model"
)

func (h *wsHandler) UserInfo(client *model.Client, message *model.Message) bool {
	msg := message.UserInfoMessage()
	client.UpdateUserInfo(msg.UserInfo)
	return true
}
