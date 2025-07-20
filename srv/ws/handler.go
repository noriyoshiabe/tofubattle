package ws

import (
	"golang.org/x/net/websocket"
	"net/http"

	"tofu/middleware/log"
	"tofu/model"
)

type wsHandler struct {
	match *model.Match
}

type messageHandler func(*model.Client, *model.Message) bool

func Handler(match *model.Match) http.Handler {
	handler := wsHandler{match: match}
	go handler.WatchLoop()
	return websocket.Handler(handler.Connection)
}

func (h *wsHandler) Connection(conn *websocket.Conn) {
	defer conn.Close()

	client := model.NewClient(conn)

	log.Info("New connection created.", "client", client)

	err := h.Identify(client)
	if err != nil {
		log.Error("h.Identify() failed.", "err", err, "client", client)
		return
	}

	log.Info("Client identified.", "client", client)

	for {
		var rawMessage string
		err := websocket.Message.Receive(client.Conn, &rawMessage)
		if err != nil {
			if err.Error() == "EOF" {
				log.Info("Disconnected.", "client", client)
				h.OnDisconnected(client)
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

		handlersMap := map[string][]messageHandler{
			"enter": {
				h.Enter,
				h.Relay,
			},
			"time": {
				h.Time,
			},
			"user_info": {
				h.UserInfo,
			},
			"leave": {
				h.Relay,
				h.Leave,
			},
			"match": {
				h.Match,
			},
			"*": {
				h.Relay,
			},
		}

		handlers, ok := handlersMap[message.Type]
		if !ok {
			handlers = handlersMap["*"]
		}

		for _, handler := range handlers {
			if !handler(client, message) {
				break
			}
		}
	}
}

func (h *wsHandler) SendMessage(client *model.Client, msg string) {
	log.Debug("Send message", "msg", msg, "client", client)

	err := websocket.Message.Send(client.Conn, msg)
	if err != nil {
		log.Error("websocket.Message.Send() failed.", "to", client.ID, "err", err, "msg", msg)
	}
}
