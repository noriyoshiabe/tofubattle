defmodule TofuTest.MatchTest do
  use TofuTest.IntegrationCase

  # The servers under test have to shorten the matchmaking interval (5 seconds
  # in production) to 50 ms, with DEBUG_MATCH_REFRESH_INTERVAL_MSEC on the Go
  # server. A room that went from four clients to three is offered again, and a
  # client waiting for a match is guided to it, only after that interval.

  @stage_id "Space"
  @other_stage_id "Manaita"

  defp match(server, stage_id) do
    Client.new()
    |> Client.connect(Servers.address(server))
    |> Client.identify()
    |> Client.match(stage_id)
  end

  defp assert_room(room_id, stage_id, client_count) do
    assert %{
             "ID" => ^room_id,
             "StageID" => ^stage_id,
             "ClientCount" => ^client_count,
             "Matching" => true
           } = Admin.room(room_id)
  end

  test "matchmaking" do
    # The first client of a stage waits at the reception.
    c1 = match(1, @stage_id)
    assert Client.receive_message!(c1)["type"] == "match_waiting"

    wait_msec(100)

    assert Admin.reception() == %{@stage_id => c1.id}

    # Each stage has its own reception.
    cx = match(1, @other_stage_id)
    assert Client.receive_message!(cx)["type"] == "match_waiting"

    wait_msec(100)

    assert Admin.reception() == %{@stage_id => c1.id, @other_stage_id => cx.id}

    # Disconnecting leaves the reception.
    Client.disconnect(cx)

    wait_msec(100)

    assert Admin.reception() == %{@stage_id => c1.id}

    # The second client is matched with the waiting one in a new room.
    c2 = match(2, @stage_id)

    msg1 = Client.receive_message!(c1)
    msg2 = Client.receive_message!(c2)

    assert msg1["type"] == "match"
    assert msg2["type"] == "match"
    assert msg1["room_id"] == msg2["room_id"]

    room_id1 = msg1["room_id"]

    Client.enter(c1, room_id1, @stage_id, true)
    Client.enter(c2, room_id1, @stage_id, true)

    wait_msec(100)

    assert Admin.reception() == %{}
    assert Admin.room_ids() == [room_id1]
    assert_same_elements(Admin.room_client_ids(room_id1), [c1.id, c2.id])
    assert_room(room_id1, @stage_id, 2)
    assert Admin.match_stage_ids() == [@stage_id]

    # Later clients join the room with a vacancy.
    c3 = match(1, @stage_id)
    msg3 = Client.receive_message!(c3)
    assert msg3["type"] == "match"
    assert msg3["room_id"] == room_id1

    Client.enter(c3, room_id1, @stage_id, true)

    wait_msec(100)

    assert Admin.room_ids() == [room_id1]
    assert_same_elements(Admin.room_client_ids(room_id1), [c1.id, c2.id, c3.id])
    assert_room(room_id1, @stage_id, 3)

    c4 = match(2, @stage_id)
    msg4 = Client.receive_message!(c4)
    assert msg4["type"] == "match"
    assert msg4["room_id"] == room_id1

    Client.enter(c4, room_id1, @stage_id, true)

    wait_msec(100)

    assert_same_elements(Admin.room_client_ids(room_id1), [c1.id, c2.id, c3.id, c4.id])
    assert_room(room_id1, @stage_id, 4)

    # When the room is full, the next client waits at the reception again.
    c5 = match(1, @stage_id)
    assert Client.receive_message!(c5)["type"] == "match_waiting"

    assert Admin.reception() == %{@stage_id => c5.id}

    c6 = match(2, @stage_id)

    msg5 = Client.receive_message!(c5)
    msg6 = Client.receive_message!(c6)

    assert msg5["type"] == "match"
    assert msg6["type"] == "match"
    assert msg5["room_id"] == msg6["room_id"]

    room_id2 = msg5["room_id"]

    Client.enter(c5, room_id2, @stage_id, true)
    Client.enter(c6, room_id2, @stage_id, true)

    wait_msec(100)

    assert_same_elements(Admin.room_ids(), [room_id1, room_id2])
    assert_same_elements(Admin.room_client_ids(room_id2), [c5.id, c6.id])
    assert_room(room_id2, @stage_id, 2)

    c7 = match(1, @stage_id)
    msg7 = Client.receive_message!(c7)
    assert msg7["type"] == "match"
    assert msg7["room_id"] == room_id2
    Client.enter(c7, room_id2, @stage_id, true)

    c8 = match(2, @stage_id)
    msg8 = Client.receive_message!(c8)
    assert msg8["type"] == "match"
    assert msg8["room_id"] == room_id2
    Client.enter(c8, room_id2, @stage_id, true)

    wait_msec(100)

    assert_same_elements(Admin.room_client_ids(room_id2), [c5.id, c6.id, c7.id, c8.id])
    assert_room(room_id2, @stage_id, 4)

    c9 = match(1, @stage_id)
    assert Client.receive_message!(c9)["type"] == "match_waiting"

    wait_msec(100)

    assert Admin.reception() == %{@stage_id => c9.id}

    # When someone leaves a full room, the waiting client is guided to it.
    Client.disconnect(c8)

    msg9 = Client.receive_message!(c9)
    assert msg9["type"] == "match"
    assert msg9["room_id"] == room_id2

    Client.enter(c9, room_id2, @stage_id, true)

    wait_msec(100)

    assert_same_elements(Admin.room_client_ids(room_id2), [c5.id, c6.id, c7.id, c9.id])
    assert Admin.reception() == %{}

    # Another stage is matched separately.
    cx1 = match(1, @other_stage_id)
    assert Client.receive_message!(cx1)["type"] == "match_waiting"

    wait_msec(100)

    cx2 = match(2, @other_stage_id)
    msgx1 = Client.receive_message!(cx1)
    msgx2 = Client.receive_message!(cx2)

    assert msgx1["type"] == "match"
    assert msgx2["type"] == "match"
    assert msgx1["room_id"] == msgx2["room_id"]

    room_idx = msgx1["room_id"]

    Client.enter(cx1, room_idx, @other_stage_id, true)
    Client.enter(cx2, room_idx, @other_stage_id, true)

    wait_msec(100)

    assert Admin.reception() == %{}
    assert_same_elements(Admin.room_ids(), [room_id1, room_id2, room_idx])
    assert_same_elements(Admin.room_client_ids(room_idx), [cx1.id, cx2.id])
    assert_room(room_idx, @other_stage_id, 2)
    assert_same_elements(Admin.match_stage_ids(), [@stage_id, @other_stage_id])

    # Nothing remains once everyone has disconnected.
    for c <- [c1, c2, c3, c4, c5, c6, c7, c9, cx1, cx2], do: Client.disconnect(c)

    wait_until(&Admin.empty?/0, "The server is not empty after everyone disconnected.")
  end
end
