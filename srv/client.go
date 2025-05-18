package main

import (
	"fmt"
	"golang.org/x/net/websocket"
	"time"
)

type Client struct {
	ID        string
	Room      *Room           `json:"-"`
	Conn      *websocket.Conn `json:"-"`
	Session   string
	IPAddress string
	UserAgent string
	Connected time.Time
}

func NewClient(conn *websocket.Conn) *Client {
	userAgent := ""
	arr, _ := conn.Request().Header["User-Agent"]
	if 0 < len(arr) {
		userAgent = arr[0]
	}

	return &Client{
		Conn:      conn,
		Session:   fmt.Sprintf("%p", conn),
		IPAddress: conn.Request().RemoteAddr,
		UserAgent: userAgent,
		Connected: time.Now(),
	}
}

func (c *Client) String() string {
	roomID := ""
	if c.Room != nil {
		roomID = c.Room.ID
	}
	return fmt.Sprintf("[id:%s room_id:%s sp:%s ip:%s ua:%s]", c.ID, roomID, c.Session, c.IPAddress, c.UserAgent)
}
