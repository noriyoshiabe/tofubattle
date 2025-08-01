package ws

import (
	"errors"
	"fmt"
	"golang.org/x/net/websocket"

	"tofu/model"
)

func (h *wsHandler) Identify(client *model.Client) error {
	var rawMessage string
	err := websocket.Message.Receive(client.Conn, &rawMessage)
	if err != nil {
		return fmt.Errorf("websocket.Message.Receive() failed err=%w", err)
	}

	message, err := model.ParseMessage(rawMessage)
	if err != nil {
		return fmt.Errorf("ParseMessage() failed err=%w", err)
	}

	if !message.IsValid() || message.Type != "identify" {
		return fmt.Errorf("Invalid message format. msg=%v", rawMessage)
	}

	msg := message.IdentifyMessage()

	client.ID = msg.From
	client.DeviceID = msg.DeviceID
	client.UserInfo = msg.UserInfo

	err = h.s.Client.WithLock(func() error {
		alreadyExists, err := h.s.Client.Exsits(client.ID)
		h.TraceStoreError(err)

		if alreadyExists {
			return errors.New("Client already exists.")
		}

		err = h.s.Client.Save(client)
		h.TraceStoreError(err)

		h.AddLocalClient(client)

		return nil
	})

	return err
}
