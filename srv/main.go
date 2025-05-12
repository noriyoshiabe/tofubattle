package main

import (
	"encoding/json"
	"fmt"
	"golang.org/x/net/websocket"
	"log/slog"
	"net/http"
	"os"
)

type Logger struct {
	logLevel int
}

type Client struct {
	ID   string
	Conn *websocket.Conn
}

func (c *Client) String() string {
	userAgent, _ := c.Conn.Request().Header["User-Agent"]
	return fmt.Sprintf("[id:%s cp:%p ip:%s ua:%s]", c.ID, c.Conn, c.Conn.Request().RemoteAddr, userAgent)
}

type Message struct {
	Type string `json:"type"`
	From string `json:"from"`
	To   string `json:"to"`
}

var log = slog.Default()
var clients = make(map[string]*Client)

func main() {
	if os.Getenv("DEBUG") == "1" {
		slog.SetLogLoggerLevel(slog.LevelDebug)
	}

	http.Handle("/ws", websocket.Handler(handleConnection))

	err := http.ListenAndServe(":8080", nil)
	if err != nil {
		log.Error("http.ListenAndServe() %v", err)
		os.Exit(1)
	}
}

func handleConnection(conn *websocket.Conn) {
	defer conn.Close()

	client := &Client{Conn: conn}
	log.Info("New connection created.", "client", client)

	for {
		var msg string
		err := websocket.Message.Receive(client.Conn, &msg)
		if err != nil {
			if err.Error() == "EOF" {
				log.Info("Disconnected.", "client", client)
				if client.ID != "" {
					delete(clients, client.ID)
				}
				break
			} else {
				log.Error("websocket.Message.Receive() failed in Recive loop.", "err", err, "client", client)
			}
		}

		log.Debug("Receive message", "msg", msg, "client", client)

		var message Message
		err = json.Unmarshal([]byte(msg), &message)
		if err != nil {
			log.Warn("json.Unmarshal() failed in Recive loop.", "err", err, "client", client)
			continue
		}

		if message.From == "" || message.Type == "" {
			log.Warn("Invalid message format.", "msg", msg, "client", client)
			continue
		}

		switch message.Type {
		case "enter":
			client.ID = message.From
			clients[client.ID] = client
		}

		if clientTo, ok := clients[message.To]; ok {
			log.Debug("Unicast message.", "to", clientTo.ID, "msg", msg)

			err := websocket.Message.Send(clientTo.Conn, msg)
			if err != nil {
				log.Error("websocket.Message.Send() failed on unicast.", "to", clientTo.ID, "err", err)
			}
		} else {
			for _, clientTo := range clients {
				if clientTo.ID != message.From {
					log.Debug("Broadcast message.", "to", clientTo.ID)

					err := websocket.Message.Send(clientTo.Conn, msg)
					if err != nil {
						log.Error("websocket.Message.Send() failed on broadcast.", "to", clientTo.ID, "err", err)
					}
				}
			}
		}
	}
}
