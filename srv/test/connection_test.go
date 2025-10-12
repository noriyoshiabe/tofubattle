package main

type ConnectionSuite struct {
	Suite
}

func (s *ConnectionSuite) Test_Connect() {
	c := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify()

	s.WaitMsec(100)

	clientIDs := s.store.SScan(ClientSet)
	s.ElementsMatch([]string{c.ID}, clientIDs)

	clientIDs = s.store.ZRange(ClientSSet)
	s.ElementsMatch([]string{c.ID}, clientIDs)

	client := s.store.GetJSON(ClientPrefix + c.ID)
	s.Equal(c.ID, client["ID"])
}

func (s *ConnectionSuite) Test_DuplicatedConnect() {
	c1 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify()

	s.WaitMsec(100)

	c2 := NewClient(c1.ID, c1.Nickname).Connect(8081).Send_Identify()

	s.WaitMsec(100)

	_, err := c1.Receive()
	s.Equal(ErrDisconnected, err)

	client := s.store.GetJSON(ClientPrefix + c2.ID)
	s.Equal(c2.ID, client["ID"])
}

func (s *ConnectionSuite) Test_DuplicatedConnect_DifferentServer() {
	c1 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify()

	s.WaitMsec(100)

	c2 := NewClient(c1.ID, c1.Nickname).Connect(8082).Send_Identify()

	s.WaitMsec(100)

	_, err := c1.Receive()
	s.Equal(ErrDisconnected, err)

	client := s.store.GetJSON(ClientPrefix + c2.ID)
	s.Equal(c2.ID, client["ID"])
}
