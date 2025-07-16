package ws

import (
	"golang.org/x/net/websocket"

	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) Time(client *model.Client, message *model.Message) {
	msg := message.TimeMessage()
	res := model.TimeResponse(msg)
	err := websocket.Message.Send(client.Conn, res)
	if err != nil {
		log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "res", res)
	}
}
