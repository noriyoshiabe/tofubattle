package main

import (
	"encoding/json"
	"golang.org/x/net/websocket"
	"log"
	"net/http"
	"os"
)

type Message struct {
	Type string `json:"type"`
}

type Broadcast struct {
  Conn *websocket.Conn
	Msg  string
}

var broadcast = make(chan *Broadcast, 100)
var clients = make(map[*websocket.Conn]struct{})

func main() {
	http.Handle("/ws", websocket.Handler(handleConnection))

	go handleMessages()

	err := http.ListenAndServe(":8080", nil)
	if err != nil {
		log.Fatal(err)
	}
}

func handleConnection(ws *websocket.Conn) {
	defer ws.Close()

	err := websocket.Message.Send(ws, `{"type":"hello"}`)
	if err != nil {
		log.Println("ERROR: websocket.Message.Send() on Hello.", err)
		return
	}

	log.Printf("INFO: new connection created. %p %s %+v", ws, ws.Request().RemoteAddr, ws.Request().Header)

	clients[ws] = struct{}{}

	for {
		var msg string
		err = websocket.Message.Receive(ws, &msg)
		if err != nil {
			log.Println("ERROR: websocket.Message.Receive() in Recive loop.", err)
			delete(clients, ws)
			break
		}

		if os.Getenv("DEBUG") == "1" {
			log.Println("DEBUG: Receive message.", msg)
		}

		var message Message
		err = json.Unmarshal([]byte(msg), &message)
		if err != nil {
			log.Println("WARNING: json.Unmarshal() failed in Recive loop.", err)
			continue
		}

		if message.Type == "" {
			log.Println("WARNING: invalid message format.", msg)
			continue
		} else if message.Type == "ping" {
			err := websocket.Message.Send(ws, `{"type":"pong"}`)
			if err != nil {
				log.Println("ERROR: websocket.Message.Send() on Pong.", err)
				return
			}
			continue
		}

		broadcast <- &Broadcast{Msg: msg, Conn: ws}
	}
}

func handleMessages() {
	for {
		b := <-broadcast

		if os.Getenv("DEBUG") == "1" {
			log.Println("DEBUG: broadcast message.", *b)
		}

		for ws := range clients {
			if ws == b.Conn {
				continue
			}

			err := websocket.Message.Send(ws, b.Msg)
			if err != nil {
				log.Println("ERROR: websocket.Message.Send() on broadcast.", err)
				delete(clients, ws)
				ws.Close()
			}
		}
	}
}
