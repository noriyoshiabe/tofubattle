package model

import (
	"fmt"
	"golang.org/x/net/websocket"
	"maps"
	"slices"
	"sync"
	"time"
)

type Client struct {
	ID        string
	Room      *Room           `json:"-"`
	Conn      *websocket.Conn `json:"-"`
	IPAddress string
	UserAgent string
	Connected time.Time
	UserInfo  map[string]interface{}
	MatchInfo struct {
		Waiting bool   `json:",omitempty"`
		StageID string `json:",omitempty"`
	}
}

var clients = make(map[string]*Client)
var muClients sync.Mutex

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

func (c *Client) Save() {
	muClients.Lock()
	clients[c.ID] = c
	muClients.Unlock()
}

func (c *Client) Destroy() {
	if c.Room != nil {
		c.Room.Leave(c)
	}

	muClients.Lock()
	delete(clients, c.ID)
	muClients.Unlock()
}

func (c *Client) String() string {
	roomID := ""
	if c.Room != nil {
		roomID = c.Room.ID
	}
	return fmt.Sprintf("[id:%s room_id:%s cp:%s ip:%s ua:%s]", c.ID, roomID, fmt.Sprintf("%p", c.Conn), c.IPAddress, c.UserAgent)
}

func AllClients() []*Client {
	muClients.Lock()
	ret := slices.Collect(maps.Values(clients))
	muClients.Unlock()
	return ret
}
