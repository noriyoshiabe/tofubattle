package main

import (
	"encoding/json"
	"fmt"
	"golang.org/x/net/websocket"
	"log"
	"strings"
	"time"
)

var sequence = 0

type Client struct {
	ID       string
	Nickname string
	RoomID   string
	StageID  string
	Matching bool
	ws       *websocket.Conn
}

func NewClient() *Client {
	sequence++
	id := fmt.Sprintf("client_%d", sequence)

	return &Client{
		ID:       id,
		Nickname: "noname",
		StageID:  "Space",
	}
}

func (c *Client) Connect() {
	if c.ws != nil {
		log.Printf("[%s] already connected.", c.ID)
		return
	}

	config, _ := websocket.NewConfig("ws://localhost:8080/ws", "http://localhost:8080")
	config.Header.Add("User-Agent", "Tofu Test CLI")

	var err error
	c.ws, err = websocket.DialConfig(config)
	if err != nil {
		log.Println(err)
	} else {
		log.Printf("[%s] connected.", c.ID)
	}

	msg := map[string]interface{}{
		"type": "identify",
		"from": c.ID,
		"user_info": map[string]interface{}{
			"nickname": c.Nickname,
		},
	}

	data, _ := json.Marshal(&msg)

	log.Printf("[%s] send: %s\n", c.ID, string(data))
	websocket.Message.Send(c.ws, data)

	go c.recvLoop()
}

func (c *Client) Disconnect() {
	if c.ws == nil {
		log.Printf("[%s] not connected.", c.ID)
		return
	}
	c.ws.Close()
}

func (c *Client) recvLoop() {
	for {
		var raw string
		err := websocket.Message.Receive(c.ws, &raw)
		if err != nil {
			if err.Error() == "EOF" {
				log.Printf("[%s] disconnected.", c.ID)
			} else if strings.Contains(err.Error(), "use of closed network connection") {
				log.Printf("[%s] disconnected.", c.ID)
			} else {
				log.Printf("[%s] recv: err=%v\n", c.ID, err)
			}
			c.ws = nil
			break
		}

		log.Printf("[%s] recv: %s\n", c.ID, raw)

		var msg map[string]interface{}
		_ = json.Unmarshal([]byte(raw), &msg)

		switch msg["type"] {
		case "match":
			c.RoomID = msg["room_id"].(string)
			log.Printf("[%s] set room_id. %+v", c.ID, c)
			c.Enter()
		case "match_finish":
			c.RoomID = ""
			log.Printf("[%s] clear room_id. %+v", c.ID, c)
		}
	}
}

func (c *Client) Enter() {
	if c.ws == nil {
		log.Printf("[%s] not connected.", c.ID)
		return
	}

	msg := map[string]interface{}{
		"type":     "enter",
		"from":     c.ID,
		"room_id":  c.RoomID,
		"stage_id": c.StageID,
		"matching": c.Matching,
	}

	data, _ := json.Marshal(&msg)

	log.Printf("[%s] send: %s\n", c.ID, string(data))
	websocket.Message.Send(c.ws, data)
}

func (c *Client) Time() {
	if c.ws == nil {
		log.Printf("[%s] not connected.", c.ID)
		return
	}

	msg := map[string]interface{}{
		"type":        "time",
		"from":        c.ID,
		"client_time": time.Now().UnixMilli(),
	}

	data, _ := json.Marshal(&msg)

	log.Printf("[%s] send: %s\n", c.ID, string(data))
	websocket.Message.Send(c.ws, data)
}

func (c *Client) UserInfo() {
	if c.ws == nil {
		log.Printf("[%s] not connected.", c.ID)
		return
	}

	msg := map[string]interface{}{
		"type": "user_info",
		"from": c.ID,
		"user_info": map[string]interface{}{
			"nickname": c.Nickname,
		},
	}

	data, _ := json.Marshal(&msg)

	log.Printf("[%s] send: %s\n", c.ID, string(data))
	websocket.Message.Send(c.ws, data)
}

func (c *Client) Leave() {
	if c.ws == nil {
		log.Printf("[%s] not connected.", c.ID)
		return
	}

	msg := map[string]interface{}{
		"type": "leave",
		"from": c.ID,
		"room_id": c.RoomID,
	}

	data, _ := json.Marshal(&msg)

	log.Printf("[%s] send: %s\n", c.ID, string(data))
	websocket.Message.Send(c.ws, data)
}

func (c *Client) Match() {
	if c.ws == nil {
		log.Printf("[%s] not connected.", c.ID)
		return
	}

	msg := map[string]interface{}{
		"type":     "match",
		"from":     c.ID,
		"stage_id": c.StageID,
	}

	data, _ := json.Marshal(&msg)

	log.Printf("[%s] send: %s\n", c.ID, string(data))
	websocket.Message.Send(c.ws, data)
}

func (c *Client) Dummy() {
	if c.ws == nil {
		log.Printf("[%s] not connected.", c.ID)
		return
	}

	msg := map[string]interface{}{
		"type":    "dummy",
		"from":    c.ID,
		"message": "hehehe.",
	}

	data, _ := json.Marshal(&msg)

	log.Printf("[%s] send: %s\n", c.ID, string(data))
	websocket.Message.Send(c.ws, data)
}
