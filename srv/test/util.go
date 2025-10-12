package main

import (
	"fmt"
	"math/rand"
	"time"
)

func RandomBase36(length int) string {
	const base36Charset = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"
	seededRand := rand.New(rand.NewSource(time.Now().UnixNano()))

	b := make([]byte, length)
	for i := range b {
		b[i] = base36Charset[seededRand.Intn(len(base36Charset))]
	}

	return string(b)
}

func RandID() string {
	return RandomBase36(8)
}

func RandNickname() string {
	return fmt.Sprintf("user-%s", RandomBase36(8))
}
