package ws

import (
	"golang.org/x/net/websocket"
	"net/http"
	"sync"

	"tofu/middleware/log"
	"tofu/model"
	"tofu/store"
)

type wsHandler struct {
	s            *store.Store
	localClients map[string]*model.Client
	mu           sync.Mutex
	inShutdown   bool
}

type messageHandler func(*model.Client, *model.Message) bool

func Handler(s *store.Store) http.Handler {
	handler := wsHandler{
		s:            s,
		localClients: make(map[string]*model.Client),
	}

	go handler.WatchLoop()
	go handler.Subscribe()
	go handler.HandleSignal()

	return websocket.Handler(handler.Connection)
}

func (h *wsHandler) Connection(conn *websocket.Conn) {
	defer conn.Close()

	if h.inShutdown {
		return
	}

	client := model.NewClient(conn)

	log.Info("New connection created.", "client", client)

	err := h.Identify(client)
	if err != nil {
		log.Error("h.Identify() failed.", "err", err, "client", client)
		return
	}

	log.Info("Client identified.", "client", client)

	if !h.AddLocalClient(client) {
		log.Debug("Duplicate connection.", "client", client)
		for {
			var msg string
			err := websocket.Message.Receive(client.Conn, &msg)
			if err != nil {
				log.Debug("websocket.Message.Receive() failed in duplicate connection.", "client", client)
				break
			}
		}
		return
	}

	h.SessionLog(SessionEventConnect, client, nil)

	for {
		var rawMessage string
		err := websocket.Message.Receive(client.Conn, &rawMessage)
		if err != nil {
			if err.Error() == "EOF" {
				log.Info("Disconnected.", "client", client)
			} else {
				if !client.Disconnected {
					log.Error("websocket.Message.Receive() failed in Recive loop.", "err", err, "client", client)
				}
			}

			h.OnDisconnected(client)
			h.DeleteLocalClient(client)

			h.SessionLog(SessionEventDisconnect, client, nil)
			break
		}

		log.Debug("Receive message", "msg", rawMessage, "client", client)

		message, err := model.ParseMessage(rawMessage)
		if err != nil {
			log.Warn("model.ParseMessage() failed in Recive loop.", "err", err, "client", client)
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
			"config": {
				h.Config,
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
