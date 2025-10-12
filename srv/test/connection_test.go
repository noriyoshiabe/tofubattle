package main

type ConnectionSuite struct {
	Suite
}

func (s *ConnectionSuite) Test_Connect() {
	c := NewClient(RandID(), RandNickname())
	c.Connect(8081)

	err := c.Send_Identify()
	s.Nil(err)
	s.WaitMsec(100)

	clientIDs := s.store.SScan(ClientSet)
	s.ElementsMatch([]string{c.ID}, clientIDs)

	clientIDs = s.store.ZRange(ClientSSet)
	s.ElementsMatch([]string{c.ID}, clientIDs)

	client := s.store.GetJSON(ClientPrefix + c.ID)
	s.Equal(c.ID, client["ID"])
}

func (s *ConnectionSuite) Test_DuplicatedConnect() {
	c1 := NewClient(RandID(), RandNickname())
	c1.Connect(8081)

	err := c1.Send_Identify()
	s.Nil(err)
	s.WaitMsec(100)

	c2 := NewClient(c1.ID, c1.Nickname)
	c2.Connect(8081)

	err = c2.Send_Identify()
	s.Nil(err)
	s.WaitMsec(100)

	_, err = c1.Receive()
	s.Equal(ErrDisconnected, err)

	client := s.store.GetJSON(ClientPrefix + c2.ID)
	s.Equal(c2.ID, client["ID"])
}

func (s *ConnectionSuite) Test_DuplicatedConnect_DifferentServer() {
	c1 := NewClient(RandID(), RandNickname())
	c1.Connect(8081)

	err := c1.Send_Identify()
	s.Nil(err)
	s.WaitMsec(100)

	c2 := NewClient(c1.ID, c1.Nickname)
	c2.Connect(8082)

	err = c2.Send_Identify()
	s.Nil(err)
	s.WaitMsec(100)

	_, err = c1.Receive()
	s.Equal(ErrDisconnected, err)

	client := s.store.GetJSON(ClientPrefix + c2.ID)
	s.Equal(c2.ID, client["ID"])
}
