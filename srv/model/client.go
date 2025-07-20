package model

import (
	"fmt"
	"golang.org/x/net/websocket"
	"maps"
	"slices"
	"sync"
	"time"

	"tofu/util"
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
	muClients.Lock()
	delete(clients, c.ID)
	muClients.Unlock()
}

func (c *Client) String() string {
	return fmt.Sprintf("[id:%s room_id:%s cp:%s ip:%s ua:%s]", c.ID, c.RoomID, fmt.Sprintf("%p", c.Conn), c.IPAddress, c.UserAgent)
}

func AllClients() []*Client {
	muClients.Lock()
	ret := slices.Collect(maps.Values(clients))
	muClients.Unlock()
	return util.EmptySliceIfNil(ret)
}

func FindClient(id string) *Client {
	muClients.Lock()
	client, _ := clients[id]
	muClients.Unlock()
	return client
}

func FindClients(ids []string) []*Client {
	ret := []*Client{}
	for _, id := range ids {
		client := FindClient(id)
		if client != nil {
			ret = append(ret, client)
		}
	}
	return ret
}
