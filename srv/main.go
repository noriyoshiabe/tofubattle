package main

import (
	"fmt"
	"golang.org/x/net/websocket"
	"log/slog"
	"net/http"
	"os"
	"time"
)

var log = slog.Default()
var port = func() string {
	if os.Getenv("PORT") != "" {
		return os.Getenv("PORT")
	} else {
		return "8080"
	}
}()

func main() {
	if os.Getenv("DEBUG") == "1" {
		slog.SetLogLoggerLevel(slog.LevelDebug)
	}

	http.Handle("/ws", websocket.Handler(handleConnection))
	http.Handle("/", http.FileServer(http.Dir(os.Getenv("STATIC_DIR"))))
	http.HandleFunc("/killmyself", killmyself)

	err := http.ListenAndServe(":"+port, nil)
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

		message, err := ParseMessage(rawMessage)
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
			room := FindOrCreateRoom(message.RoomID)
			room.Enter(client)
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

func killmyself(w http.ResponseWriter, req *http.Request) {
	log.Info("called killmyself()")
	fmt.Fprintf(w, "I will kill myself after this response.")

	go func() {
		time.Sleep(1 * time.Second)
		log.Info("bye.")
		os.Exit(0)
	}()
}
