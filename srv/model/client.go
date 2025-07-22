package model

import (
	"fmt"
	"time"

	"golang.org/x/net/websocket"
)

type Client struct {
	Conn      *websocket.Conn `json:"-"`
	ID        string
	RoomID    string
	IPAddress string
	UserAgent string
	Connected time.Time
	UserInfo  map[string]interface{}
	MatchInfo struct {
		Waiting bool   `json:",omitempty"`
		StageID string `json:",omitempty"`
	}

	Disconnected bool `json:"-"`
}

func NewClient(conn *websocket.Conn) *Client {
	userAgent := ""
	arr, _ := conn.Request().Header["User-Agent"]
	if 0 < len(arr) {
		userAgent = arr[0]
	}

	client := &Client{
		Conn:      conn,
		IPAddress: conn.Request().RemoteAddr,
		UserAgent: userAgent,
		Connected: time.Now(),
		UserInfo:  make(map[string]interface{}),
	}

	return client
}

func (c *Client) String() string {
	return fmt.Sprintf("[id:%s room_id:%s cp:%s ip:%s ua:%s]", c.ID, c.RoomID, fmt.Sprintf("%p", c.Conn), c.IPAddress, c.UserAgent)
}
