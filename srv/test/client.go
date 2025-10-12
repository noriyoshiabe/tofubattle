package main

import (
	"encoding/json"
	"errors"
	"fmt"
	"golang.org/x/net/websocket"
)

var ErrDisconnected = errors.New("Disconnected")

var connections = make(map[string]*websocket.Conn)

func connectionKey(c *websocket.Conn) string {
	return fmt.Sprintf("%p", c)
}

func ClientDissconnectAll() {
	for _, connection := range connections {
		connection.Close()
	}
}

type Client struct {
	ID       string
	Nickname string
	ws       *websocket.Conn
}

func NewClient(id string, nickname string) *Client {
	return &Client{
		ID:       id,
		Nickname: nickname,
	}
}

func (c *Client) Connect(port int) {
	if c.ws != nil {
		panic(fmt.Sprintf("[%s] already connected.", c.ID))
	}

	wsEndporint := fmt.Sprintf("ws://localhost:%d/ws", port)
	httpEndporint := fmt.Sprintf("http://localhost:%d", port)

	config, _ := websocket.NewConfig(wsEndporint, httpEndporint)
	config.Header.Add("User-Agent", "Tofu Test Client")

	var err error
	c.ws, err = websocket.DialConfig(config)
	if err != nil {
		panic(err)
	}

	connections[connectionKey(c.ws)] = c.ws
}

func (c *Client) Disconnect() {
	if c.ws == nil {
		panic(fmt.Sprintf("[%s] not connected.", c.ID))
	}
	c.ws.Close()

	delete(connections, connectionKey(c.ws))
}

func (c *Client) Send(_type string, data map[string]interface{}) error {
	if c.ws == nil {
		panic(fmt.Sprintf("[%s] not connected.", c.ID))
	}

	msg := map[string]interface{}{
		"type": _type,
		"from": c.ID,
	}

	for key, value := range data {
		msg[key] = value
	}

	bytes, _ := json.Marshal(&msg)
	return websocket.Message.Send(c.ws, bytes)
}

func (c *Client) Receive() (map[string]interface{}, error) {
	var raw string
	err := websocket.Message.Receive(c.ws, &raw)
	if err != nil {
		c.ws = nil

		if err.Error() == "EOF" {
			return nil, ErrDisconnected
		} else {
			return nil, err
		}
	}

	var msg map[string]interface{}
	err = json.Unmarshal([]byte(raw), &msg)
	if err != nil {
		return nil, err
	}

	return msg, err
}

func (c *Client) Send_Identify() error {
	return c.Send("identify", map[string]interface{}{
		"user_info": map[string]interface{}{
			"nickname": c.Nickname,
		},
	})
}
