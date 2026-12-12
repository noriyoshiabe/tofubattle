defmodule TofuTest.RoomTest do
  use TofuTest.IntegrationCase

  @stage_id "Space"

  defp enter(server, room_id, matching) do
    Client.new()
    |> Client.connect(Servers.address(server))
    |> Client.identify()
    |> Client.enter(room_id, @stage_id, matching)
  end

  test "a room takes up to four clients" do
    room_id = "TEST"

    c1 = enter(1, room_id, false)
    assert Client.receive_message!(c1)["type"] == "room"

    c2 = enter(2, room_id, false)
    assert Client.receive_message!(c2)["type"] == "room"

    c3 = enter(1, room_id, false)
    assert Client.receive_message!(c3)["type"] == "room"

    c4 = enter(2, room_id, false)
    assert Client.receive_message!(c4)["type"] == "room"

    c5 = enter(1, room_id, false)
    assert Client.receive_message!(c5)["type"] == "no_vacancy"

    c6 = enter(2, room_id, true)
    assert Client.receive_message!(c6)["type"] == "forbidden"

    assert Admin.room_ids() == [room_id]
    assert_same_elements(Admin.room_client_ids(room_id), [c1.id, c2.id, c3.id, c4.id])

    assert %{"ID" => ^room_id, "StageID" => @stage_id, "ClientCount" => 4, "Matching" => false} =
             Admin.room(room_id)
  end

  test "leaving is relayed to the others, and the room is deleted when empty" do
    room_id = "TEST"

    c1 = enter(1, room_id, false)
    assert Client.receive_message!(c1)["type"] == "room"

    c2 = enter(2, room_id, false)
    assert Client.receive_message!(c2)["type"] == "room"

    wait_msec(100)

    Client.leave(c1, room_id)

    assert %{"type" => "leave", "room_id" => ^room_id, "from" => from} =
             Client.receive_message!(c2)

    assert from == c1.id

    wait_msec(100)

    assert Admin.room_client_ids(room_id) == [c2.id]

    Client.leave(c2, room_id)

    wait_msec(100)

    assert Admin.room_client_ids(room_id) == []
    assert Admin.room_ids() == []
  end

  test "messages are relayed only within the room" do
    c1 = enter(1, "TEST1", false)
    assert Client.receive_message!(c1)["type"] == "room"

    c2 = enter(1, "TEST2", false)
    assert Client.receive_message!(c2)["type"] == "room"

    wait_msec(100)

    _ = enter(2, "TEST1", false)

    assert Client.receive_message!(c1)["type"] == "enter"
    assert Client.receive_message(c2, 100) == {:error, :timeout}
  end
end
