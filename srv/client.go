package main

import (
	"fmt"
	"golang.org/x/net/websocket"
)

type Client struct {
	ID   string
	Room *Room
	Conn *websocket.Conn
}

func (c *Client) String() string {
	userAgent, _ := c.Conn.Request().Header["User-Agent"]
	roomID := ""
	if c.Room != nil {
		roomID = c.Room.ID
	}
	return fmt.Sprintf("[id:%s room_id:%s cp:%p ip:%s ua:%s]", c.ID, roomID, c.Conn, c.Conn.Request().RemoteAddr, userAgent)
}
