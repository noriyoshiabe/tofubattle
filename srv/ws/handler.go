package ws

import (
	"golang.org/x/net/websocket"
	"net/http"
	"sync"

	"tofu/middleware"
	"tofu/middleware/log"
	"tofu/model"
	"tofu/store"
)

type wsHandler struct {
	middleware.Handler

	s            *store.Store
	localClients map[string]*model.Client
	stat         stat
	mu           sync.Mutex
	inShutdown   bool
}

type messageHandler func(*model.Client, *model.Message) bool

func Handler(s *store.Store) (http.Handler, http.Handler) {
	handler := wsHandler{
		s:            s,
		localClients: make(map[string]*model.Client),
	}

	go handler.WatchLoop()
	go handler.Subscribe()
	go handler.HandleSignal()

	return websocket.Handler(handler.Connection), &handler.stat
}

func (h *wsHandler) Connection(conn *websocket.Conn) {
	h.stat.incrementConnectionCount()

	defer func() {
		h.stat.decrementConnectionCount()
		conn.Close()
	}()

	if h.inShutdown {
		return
	}

	client := model.NewClient(conn)

	log.Debug("New client created.", "client", client)

	err := h.Identify(client)
	if err != nil {
		log.Warn("h.Identify() failed.", "err", err, "client", client)
		return
	}

	log.Debug("New connection created.", "client", client)
	h.SessionLog(SessionEventConnect, client, nil)

	for {
		var rawMessage string
		err := websocket.Message.Receive(client.Conn, &rawMessage)
		if err != nil {
			if err.Error() != "EOF" {
				if !client.Disconnected {
					log.Warn("websocket.Message.Receive() failed in Recive loop.", "err", err, "client", client)
				}
			}

			if !client.Disconnected {
				h.OnDisconnected(client)
				h.DeleteLocalClient(client)
			}

			log.Debug("Disconnected.", "client", client)
			h.SessionLog(SessionEventDisconnect, client, nil)
			break
		}

		log.Debug("Receive message", "rawMessage", rawMessage, "client", client)

		message, err := model.ParseMessage(rawMessage)
		if err != nil {
			log.Warn("model.ParseMessage() failed in Recive loop.", "err", err, "client", client)
			continue
		}

		if !message.IsValid() {
			log.Warn("Invalid message format.", "rawMessage", rawMessage, "client", client)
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
			"ping": {
				h.Ping,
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
