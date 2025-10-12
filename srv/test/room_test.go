package main

type RoomSuite struct {
	Suite
}

func (s *RoomSuite) Test_Enter() {
	roomID := "TEST"
	stageID := "Space"

	c1 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Enter(roomID, stageID, false)
	s.Equal("room", c1.MustReceive()["type"])

	c2 := NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Enter(roomID, stageID, false)
	s.Equal("room", c2.MustReceive()["type"])

	c3 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Enter(roomID, stageID, false)
	s.Equal("room", c3.MustReceive()["type"])

	c4 := NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Enter(roomID, stageID, false)
	s.Equal("room", c4.MustReceive()["type"])

	c5 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Enter(roomID, stageID, false)
	s.Equal("no_vacancy", c5.MustReceive()["type"])

	c6 := NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Enter(roomID, stageID, true)
	s.Equal("forbidden", c6.MustReceive()["type"])

	roomIDs := s.store.ZRange(RoomSSet)
	s.ElementsMatch([]string{roomID}, roomIDs)

	clientIDs := s.store.SScan(RoomClientSet(roomID))
	s.ElementsMatch([]string{c1.ID, c2.ID, c3.ID, c4.ID}, clientIDs)

	room := s.store.GetJSON(RoomPrefix + roomID)
	s.Equal(roomID, room["ID"])
	s.Equal(stageID, room["StageID"])
	s.Equal(float64(4), room["ClientCount"])
	s.Equal(false, room["Matching"])
}

func (s *RoomSuite) Test_Leave() {
	roomID := "TEST"
	stageID := "Space"

	c1 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Enter(roomID, stageID, false)
	s.Equal("room", c1.MustReceive()["type"])

	c2 := NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Enter(roomID, stageID, false)
	s.Equal("room", c2.MustReceive()["type"])

	s.WaitMsec(100)

	c1.Send_Leave(roomID)

	msg := c2.MustReceive()
	s.Equal("leave", msg["type"])
	s.Equal(roomID, msg["room_id"])
	s.Equal(c1.ID, msg["from"])

	s.WaitMsec(100)

	clientIDs := s.store.SScan(RoomClientSet(roomID))
	s.ElementsMatch([]string{c2.ID}, clientIDs)

	c2.Send_Leave(roomID)

	s.WaitMsec(100)

	clientIDs = s.store.SScan(RoomClientSet(roomID))
	s.ElementsMatch([]string{}, clientIDs)

	roomIDs := s.store.ZRange(RoomSSet)
	s.ElementsMatch([]string{}, roomIDs)
}

func (s *RoomSuite) Test_Relay() {
	roomID1 := "TEST1"
	roomID2 := "TEST2"
	stageID := "Space"

	c1 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Enter(roomID1, stageID, false)
	s.Equal("room", c1.MustReceive()["type"])

	c2 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Enter(roomID2, stageID, false)
	s.Equal("room", c2.MustReceive()["type"])

	s.WaitMsec(100)

	_ = NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Enter(roomID1, stageID, false)

	s.Equal("enter", c1.MustReceive()["type"])
	s.Equal(NilMessage, c2.MustReceiveWithTimoutMsec(100))
}
