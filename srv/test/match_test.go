package main

type MatchSuite struct {
	Suite
}

func (s *MatchSuite) Test_MatchMaking() {
	stageID1 := "Space"
	stageIDX := "Manaita"

	c1 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Match(stageID1)
	s.Equal("match_waiting", c1.MustReceive()["type"])

	s.WaitMsec(100)

	reception := s.store.HGetAll(Reception)
	s.Equal(map[string]string{
		stageID1: c1.ID,
	}, reception)

	cX := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Match(stageIDX)
	s.Equal("match_waiting", cX.MustReceive()["type"])

	s.WaitMsec(100)

	reception = s.store.HGetAll(Reception)
	s.Equal(map[string]string{
		stageID1: c1.ID,
		stageIDX: cX.ID,
	}, reception)

	cX.Disconnect()

	s.WaitMsec(100)

	reception = s.store.HGetAll(Reception)
	s.Equal(map[string]string{
		stageID1: c1.ID,
	}, reception)

	c2 := NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Match(stageID1)

	msg1 := c1.MustReceive()
	msg2 := c2.MustReceive()

	s.Equal("match", msg1["type"])
	s.Equal("match", msg2["type"])
	s.Equal(msg1["room_id"], msg2["room_id"])

	roomID1 := msg1["room_id"].(string)

	c1.Send_Enter(roomID1, stageID1, true)
	c2.Send_Enter(roomID1, stageID1, true)

	s.WaitMsec(100)

	reception = s.store.HGetAll(Reception)
	s.Equal(map[string]string{}, reception)

	roomIDs := s.store.ZRange(RoomSSet)
	s.ElementsMatch([]string{roomID1}, roomIDs)

	clientIDs := s.store.SScan(RoomClientSet(roomID1))
	s.ElementsMatch([]string{c1.ID, c2.ID}, clientIDs)

	room := s.store.GetJSON(RoomPrefix + roomID1)
	s.Equal(roomID1, room["ID"])
	s.Equal(stageID1, room["StageID"])
	s.Equal(float64(2), room["ClientCount"])
	s.Equal(true, room["Matching"])

	stageIDs := s.store.SScan(MatchStageSet)
	s.ElementsMatch([]string{stageID1}, stageIDs)

	c3 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Match(stageID1)

	msg3 := c3.MustReceive()
	s.Equal("match", msg3["type"])
	s.Equal(msg1["room_id"], msg3["room_id"])

	c3.Send_Enter(roomID1, stageID1, true)

	s.WaitMsec(100)

	roomIDs = s.store.ZRange(RoomSSet)
	s.ElementsMatch([]string{roomID1}, roomIDs)

	clientIDs = s.store.SScan(RoomClientSet(roomID1))
	s.ElementsMatch([]string{c1.ID, c2.ID, c3.ID}, clientIDs)

	room = s.store.GetJSON(RoomPrefix + roomID1)
	s.Equal(roomID1, room["ID"])
	s.Equal(stageID1, room["StageID"])
	s.Equal(float64(3), room["ClientCount"])
	s.Equal(true, room["Matching"])

	c4 := NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Match(stageID1)

	msg4 := c4.MustReceive()
	s.Equal("match", msg3["type"])
	s.Equal(msg1["room_id"], msg4["room_id"])

	c4.Send_Enter(roomID1, stageID1, true)

	s.WaitMsec(100)

	clientIDs = s.store.SScan(RoomClientSet(roomID1))
	s.ElementsMatch([]string{c1.ID, c2.ID, c3.ID, c4.ID}, clientIDs)

	room = s.store.GetJSON(RoomPrefix + roomID1)
	s.Equal(roomID1, room["ID"])
	s.Equal(stageID1, room["StageID"])
	s.Equal(float64(4), room["ClientCount"])
	s.Equal(true, room["Matching"])

	c5 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Match(stageID1)
	s.Equal("match_waiting", c5.MustReceive()["type"])

	reception = s.store.HGetAll(Reception)
	s.Equal(map[string]string{
		stageID1: c5.ID,
	}, reception)

	c6 := NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Match(stageID1)

	msg5 := c5.MustReceive()
	msg6 := c6.MustReceive()

	s.Equal("match", msg5["type"])
	s.Equal("match", msg6["type"])
	s.Equal(msg5["room_id"], msg5["room_id"])

	roomID2 := msg5["room_id"].(string)

	c5.Send_Enter(roomID2, stageID1, true)
	c6.Send_Enter(roomID2, stageID1, true)

	s.WaitMsec(100)

	roomIDs = s.store.ZRange(RoomSSet)
	s.ElementsMatch([]string{roomID1, roomID2}, roomIDs)

	clientIDs = s.store.SScan(RoomClientSet(roomID2))
	s.ElementsMatch([]string{c5.ID, c6.ID}, clientIDs)

	room = s.store.GetJSON(RoomPrefix + roomID2)
	s.Equal(roomID2, room["ID"])
	s.Equal(stageID1, room["StageID"])
	s.Equal(float64(2), room["ClientCount"])
	s.Equal(true, room["Matching"])

	c7 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Match(stageID1)
	msg7 := c7.MustReceive()
	s.Equal("match", msg7["type"])
	s.Equal(msg5["room_id"], msg7["room_id"])
	c7.Send_Enter(roomID2, stageID1, true)

	c8 := NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Match(stageID1)
	msg8 := c8.MustReceive()
	s.Equal("match", msg8["type"])
	s.Equal(msg5["room_id"], msg8["room_id"])
	c8.Send_Enter(roomID2, stageID1, true)

	s.WaitMsec(100)

	clientIDs = s.store.SScan(RoomClientSet(roomID2))
	s.ElementsMatch([]string{c5.ID, c6.ID, c7.ID, c8.ID}, clientIDs)

	room = s.store.GetJSON(RoomPrefix + roomID2)
	s.Equal(roomID2, room["ID"])
	s.Equal(stageID1, room["StageID"])
	s.Equal(float64(4), room["ClientCount"])
	s.Equal(true, room["Matching"])

	c9 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Match(stageID1)
	s.Equal("match_waiting", c9.MustReceive()["type"])

	s.WaitMsec(100)

	reception = s.store.HGetAll(Reception)
	s.Equal(map[string]string{
		stageID1: c9.ID,
	}, reception)

	c8.Disconnect()

	msg9 := c9.MustReceive()
	s.Equal("match", msg9["type"])
	s.Equal(msg5["room_id"], msg9["room_id"])

	c9.Send_Enter(roomID2, stageID1, true)

	s.WaitMsec(100)

	clientIDs = s.store.SScan(RoomClientSet(roomID2))
	s.ElementsMatch([]string{c5.ID, c6.ID, c7.ID, c9.ID}, clientIDs)

	reception = s.store.HGetAll(Reception)
	s.Equal(map[string]string{}, reception)

	cX1 := NewClient(RandID(), RandNickname()).Connect(8081).Send_Identify().Send_Match(stageIDX)
	s.Equal("match_waiting", cX1.MustReceive()["type"])

	s.WaitMsec(100)

	cX2 := NewClient(RandID(), RandNickname()).Connect(8082).Send_Identify().Send_Match(stageIDX)
	msgX1 := cX1.MustReceive()
	msgX2 := cX2.MustReceive()

	s.Equal("match", msgX1["type"])
	s.Equal("match", msgX2["type"])
	s.Equal(msgX1["room_id"], msgX2["room_id"])

	roomIDX := msgX1["room_id"].(string)

	cX1.Send_Enter(roomIDX, stageIDX, true)
	cX2.Send_Enter(roomIDX, stageIDX, true)

	s.WaitMsec(100)

	reception = s.store.HGetAll(Reception)
	s.Equal(map[string]string{}, reception)

	roomIDs = s.store.ZRange(RoomSSet)
	s.ElementsMatch([]string{roomID1, roomID2, roomIDX}, roomIDs)

	clientIDs = s.store.SScan(RoomClientSet(roomIDX))
	s.ElementsMatch([]string{cX1.ID, cX2.ID}, clientIDs)

	room = s.store.GetJSON(RoomPrefix + roomIDX)
	s.Equal(roomIDX, room["ID"])
	s.Equal(stageIDX, room["StageID"])
	s.Equal(float64(2), room["ClientCount"])
	s.Equal(true, room["Matching"])

	stageIDs = s.store.SScan(MatchStageSet)
	s.ElementsMatch([]string{stageID1, stageIDX}, stageIDs)

	c1.Disconnect()
	c2.Disconnect()
	c3.Disconnect()
	c4.Disconnect()
	c5.Disconnect()
	c6.Disconnect()
	c7.Disconnect()
	c9.Disconnect()

	cX1.Disconnect()
	cX2.Disconnect()

	s.WaitMsec(100)

	keys := s.store.Keys("*")
	s.Equal([]string{}, keys)
}
