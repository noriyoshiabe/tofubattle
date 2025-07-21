package main

import (
	"io"
	"log"
	"os"
	"strings"

	"github.com/chzyer/readline"
)

func main() {
	log.SetOutput(os.Stdout)

	rl, err := readline.New("")
	if err != nil {
		log.Fatal(err)
	}
	defer rl.Close()

	cli := NewCLI()

	for {
		if cli.Client != nil {
			rl.SetPrompt(cli.Client.ID + "> ")
		} else {
			rl.SetPrompt("> ")
		}

		line, err := rl.Readline()

		switch err {
		case nil:
		case io.EOF, readline.ErrInterrupt:
			os.Exit(0)
		default:
			log.Fatal(err)
		}

		if strings.HasPrefix(line, "//") {
			continue
		}

		args := strings.Fields(line)
		if 0 == len(args) {
			continue
		}

		cli.Exec(args)
	}
}
