package main

import (
	"testing"
	"time"

	"github.com/stretchr/testify/suite"
)

type Suite struct {
	suite.Suite
	store *Store
}

func (s *Suite) SetupSuite() {
	s.store = NewStore()
}

func (s *Suite) BeforeTest(suiteName, testName string) {
	s.store.FlushDB()
}

func (s *Suite) AfterTest(suiteName, testName string) {
	ClientDissconnectAll()
}

func (s *Suite) WaitMsec(msec time.Duration) {
	time.Sleep(msec * time.Millisecond)
}

func (s *Suite) WaitForever() {
	c := make(chan bool)
	<-c
}

func Test_Main(t *testing.T) {
	suite.Run(t, new(ConnectionSuite))
	suite.Run(t, new(RoomSuite))
	suite.Run(t, new(MatchSuite))
}
