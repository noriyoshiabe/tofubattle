package ws

import (
	"golang.org/x/net/websocket"

	"tofu/middleware/log"
	"tofu/model"
)

func (h *wsHandler) SendMessage(client *model.Client, msg string) {
	log.Debug("Send message", "rawMessage", msg, "client", client)

	err := websocket.Message.Send(client.Conn, msg)
	if err != nil {
		log.Error("websocket.Message.Send() failed.", "to", client.ID, "err", err, "rawMessage", msg)
	}
}
