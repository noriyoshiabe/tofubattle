package ws

import (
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
			log.Debug("Client already exists.", "client", client)

			localClient := h.LocalClient(client.ID)

			if localClient != nil {
				log.Debug("Local client exists. Dispose.", "localClient", localClient)

				localClient.Disconnected = true
				localClient.Conn.Close()
				h.OnDisconnected(localClient)
				h.DeleteLocalClient(localClient)
			} else {
				log.Debug("Local client does not exist. Publish dispose message.", "client", client)

				// In advance clear client infomation from Redis.
				// Other server disposes only local connection.
				h.OnDisconnected(client)

				err = h.s.Client.PublishMessage(client.ID, model.DisposeMessageToOtherServer(client))
				h.TraceStoreError(err)
			}
		}

		err = h.s.Client.Save(client)
		h.TraceStoreError(err)

		h.AddLocalClient(client)

		return nil
	})

	return err
}
