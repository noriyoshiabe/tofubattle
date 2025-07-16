package ws

import (
	"golang.org/x/net/websocket"
	"net/http"

	"tofu/middleware/log"
	"tofu/model"
)

type wsHandler struct{}

func Handler() http.Handler {
	handler := wsHandler{}
	return websocket.Handler(handler.Connection)
}

func (h *wsHandler) Connection(conn *websocket.Conn) {
	defer conn.Close()

	client := model.NewClient(conn)
	log.Info("New connection created.", "client", client)

	for {
		var rawMessage string
		err := websocket.Message.Receive(client.Conn, &rawMessage)
		if err != nil {
			if err.Error() == "EOF" {
				log.Info("Disconnected.", "client", client)
				if client.Room != nil {
					client.Room.Leave(client)
				}
				break
			} else {
				log.Error("websocket.Message.Receive() failed in Recive loop.", "err", err, "client", client)
			}
		}

		log.Debug("Receive message", "msg", rawMessage, "client", client)

		message, err := model.ParseMessage(rawMessage)
		if err != nil {
			log.Warn("ParseMessage() failed in Recive loop.", "err", err, "client", client)
			continue
		}

		if !message.IsValid() {
			log.Warn("Invalid message format.", "msg", rawMessage, "client", client)
			continue
		}

		switch message.Type {
		case "enter":
			client.ID = message.From
			client.UpdateUserInfo(message.UserInfo)

			room := model.FindOrCreateRoom(message.RoomID, message.StageID)
			if old := room.FindClient(client.ID); old != nil {
				room.Leave(old)
			}

			msg := model.RoomResponse(room)
			err := websocket.Message.Send(client.Conn, msg)
			if err != nil {
				log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "msg", msg)
			}

			msg = model.ConfigInstance().ToMessage()
			err = websocket.Message.Send(client.Conn, msg)
			if err != nil {
				log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "msg", msg)
			}

			room.Enter(client)
		case "time":
			msg := model.TimeResponse(message)
			err := websocket.Message.Send(client.Conn, msg)
			if err != nil {
				log.Error("websocket.Message.Send() failed on unicast.", "to", client.ID, "err", err, "msg", msg)
			}
			continue
		case "user_info":
			client.UpdateUserInfo(message.UserInfo)
			continue
		default:
			if client.Room == nil {
				log.Warn("Invalid message before enter room.", "msg", rawMessage, "client", client)
				continue
			}
		}

		if message.To != "" {
			if clientTo := client.Room.FindClient(message.To); clientTo == nil {
				continue
			} else {
				log.Debug("Unicast message.", "to", clientTo.ID, "msg", rawMessage)

				err := websocket.Message.Send(clientTo.Conn, rawMessage)
				if err != nil {
					log.Error("websocket.Message.Send() failed on unicast.", "to", clientTo.ID, "err", err, "msg", rawMessage)
				}
			}
		} else {
			for _, clientTo := range client.Room.OtherClients(client.ID) {
				log.Debug("Broadcast message.", "to", clientTo.ID)

				err := websocket.Message.Send(clientTo.Conn, rawMessage)
				if err != nil {
					log.Error("websocket.Message.Send() failed on broadcast.", "to", clientTo.ID, "err", err, "msg", rawMessage)
				}
			}
		}

		if message.Type == "leave" {
			client.Room.Leave(client)
		}
	}
}
