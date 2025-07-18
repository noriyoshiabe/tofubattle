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
	Session   string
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
		Session:   fmt.Sprintf("%p", conn),
		IPAddress: conn.Request().RemoteAddr,
		UserAgent: userAgent,
		Connected: time.Now(),
		UserInfo:  make(map[string]interface{}),
	}

	muClients.Lock()
	clients[client.Session] = client
	muClients.Unlock()

	return client
}

func (c *Client) Destroy() {
	if c.Room != nil {
		c.Room.Leave(c)
	}

	muClients.Lock()
	delete(clients, c.Session)
	muClients.Unlock()
}

func (c *Client) String() string {
	roomID := ""
	if c.Room != nil {
		roomID = c.Room.ID
	}
	return fmt.Sprintf("[id:%s room_id:%s sp:%s ip:%s ua:%s]", c.ID, roomID, c.Session, c.IPAddress, c.UserAgent)
}

func (c *Client) UpdateUserInfo(userInfo map[string]interface{}) {
	maps.Copy(c.UserInfo, userInfo)
}

func AllClients() []*Client {
	muClients.Lock()
	ret := slices.Collect(maps.Values(clients))
	muClients.Unlock()
	return ret
}
