package model

import (
	"fmt"
	"time"

	"golang.org/x/net/websocket"

	"tofu/util"
)

type Client struct {
	Conn      *websocket.Conn `json:"-"`
	ID        string
	DeviceID  string
	RoomID    string
	IPAddress string
	UserAgent string
	Connected time.Time
	UserInfo  UserInfo
	MatchInfo struct {
		Waiting bool   `json:",omitempty"`
		StageID string `json:",omitempty"`
	}

	Disconnected bool `json:"-"`
	Disposed     bool `json:"-"`
}

type UserInfo struct {
	Nickname string `json:"nickname"`
}

func NewClient(conn *websocket.Conn) *Client {
	r := conn.Request()

	client := &Client{
		Conn:      conn,
		IPAddress: util.RemoteAddr(r),
		UserAgent: r.Header.Get("User-Agent"),
		Connected: time.Now(),
	}

	return client
}

func (c *Client) String() string {
	return fmt.Sprintf("[id:%s room_id:%s cp:%s ip:%s ua:%s]", c.ID, c.RoomID, fmt.Sprintf("%p", c.Conn), c.IPAddress, c.UserAgent)
}
