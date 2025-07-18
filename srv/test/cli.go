package main

import (
	"fmt"
	"log"
	"strconv"
	"time"
)

type CLI struct {
	Client  *Client
	Clients map[string]*Client
	Admin   *Admin
}

func NewCLI() *CLI {
	return &CLI{
		Clients: make(map[string]*Client),
		Admin:   NewAdmin(),
	}
}

func (c *CLI) Exec(args []string) {
	fn, ok := map[string]func([]string){
		"client":     c.client,
		"connect":    c.connect,
		"disconnect": c.disconnect,
		"send":       c.send,
		"wait":       c.wait,
		"admin":      c.admin,
	}[args[0]]

	if ok {
		fn(args[1:])
	} else {
		log.Printf("Unknown command. %s", args[0])
	}
}

func (c *CLI) client(args []string) {
	if 1 > len(args) {
		log.Printf("args for client command is required.")
		return
	}

	switch args[0] {
	case "new":
		c.Client = NewClient()
		log.Printf("[%s] created. %+v", c.Client.ID, c.Client)
		c.Clients[c.Client.ID] = c.Client
	case "select":
		if client, ok := c.Clients[fmt.Sprintf("client_%s", args[1])]; ok {
			c.Client = client
			log.Printf("[%s] selected. %+v", client.ID, client)
		} else {
			log.Printf("[%s] not exists. %+v", client.ID, client)
		}
	case "nickname":
		if c.Client == nil {
			log.Printf("Client not selected.")
		} else {
			if 2 > len(args) {
				log.Printf("args for nickname is required.")
			} else {
				c.Client.Nickname = args[1]
				log.Printf("[%s] set nickname. %+v", c.Client.ID, c.Client)
			}
		}
	case "room_id":
		if c.Client == nil {
			log.Printf("Client not selected.")
		} else {
			if 2 > len(args) {
				log.Printf("args for room_id is required.")
			} else {
				c.Client.RoomID = args[1]
				log.Printf("[%s] set room_id. %+v", c.Client.ID, c.Client)
			}
		}
	case "stage_id":
		if c.Client == nil {
			log.Printf("Client not selected.")
		} else {
			if 2 > len(args) {
				log.Printf("args for stage_id is required.")
			} else {
				c.Client.StageID = args[1]
				log.Printf("[%s] set stage_id. %+v", c.Client.ID, c.Client)
			}
		}
	case "matching":
		if c.Client == nil {
			log.Printf("Client not selected.")
		} else {
			if 2 > len(args) {
				log.Printf("args for matching is required.")
			} else {
				switch args[1] {
				case "true":
					c.Client.Matching = true
					log.Printf("[%s] set matching true. %+v", c.Client.ID, c.Client)
				case "false":
					c.Client.Matching = false
					log.Printf("[%s] set matching false. %+v", c.Client.ID, c.Client)
				default:
					log.Printf("Invalid value for matching command: %s", args[1])
				}
			}
		}
	default:
		log.Printf("Unknown client command: %s", args[0])
	}
}

func (c *CLI) connect(args []string) {
	if c.Client == nil {
		log.Printf("Client not selected.")
		return
	}
	c.Client.Connect()
}

func (c *CLI) disconnect(args []string) {
	if c.Client == nil {
		log.Printf("Client not selected.")
		return
	}
	c.Client.Disconnect()
}

func (c *CLI) send(args []string) {
	if c.Client == nil {
		log.Printf("Client not selected.")
		return
	}

	if 1 > len(args) {
		log.Printf("args for send command is required.")
		return
	}

	switch args[0] {
	case "enter":
		c.Client.Enter()
	case "time":
		c.Client.Time()
	case "user_info":
		c.Client.UserInfo()
	case "leave":
		c.Client.Leave()
	case "match":
		c.Client.Match()
	case "dummy":
		c.Client.Dummy()
	default:
		log.Printf("Unknown message type: %s", args[0])
	}
}

func (c *CLI) admin(args []string) {
	if 1 > len(args) {
		log.Printf("args for admin command is required.")
		return
	}

	switch args[0] {
	case "rooms":
		c.Admin.Rooms()
	case "room":
		if 2 > len(args) {
			log.Printf("args for admin:room command is required.")
			return
		}

		switch len(args) {
		case 2:
			c.Admin.Room(args[1])
		case 3:
			if args[2] == "clients" {
				c.Admin.RoomClients(args[1])
			} else {
				log.Printf("unknown args for admin command. args[2]: %s", args[2])
			}
		default:
			log.Printf("Invalid args count for admin command. len(args): %d", len(args))
		}
	case "match":
		c.Admin.Match()
	}
}

func (c *CLI) wait(args []string) {
	if 1 > len(args) {
		log.Printf("args for wait command is required.")
		return
	}

	n, _ := strconv.ParseInt(args[0], 10, 64)
	time.Sleep(time.Duration(n) * time.Millisecond)
}
