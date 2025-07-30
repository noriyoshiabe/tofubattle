package ws

import (
	"errors"
	"fmt"
	"golang.org/x/net/websocket"

	"tofu/middleware/log"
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

	if err != nil {
		h.handleDuplicateConnection(client)
	}

	return err
}

func (h *wsHandler) handleDuplicateConnection(client *model.Client) {
	for {
		var msg string
		err := websocket.Message.Receive(client.Conn, &msg)
		if err != nil {
			if err.Error() == "EOF" {
				log.Debug("Disconnected duplicate connection.", "client", client)
			} else {
				log.Debug("websocket.Message.Receive() failed in handleDuplicateConnection.", "client", client)
			}
			break
		}
	}
}
