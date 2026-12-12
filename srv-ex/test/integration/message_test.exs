defmodule TofuTest.MessageTest do
  use TofuTest.IntegrationCase

  @stage_id "Space"

  defp identified(server \\ 1) do
    Client.new() |> Client.connect(Servers.address(server)) |> Client.identify()
  end

  defp entered(room_id, server \\ 1) do
    c = identified(server) |> Client.enter(room_id, @stage_id, false)
    assert Client.receive_message!(c)["type"] == "room"
    c
  end

  test "the connection is closed if the first message is not identify" do
    c = Client.new() |> Client.connect(Servers.address(1)) |> Client.send_message("ping")

    assert Client.receive_message(c) == {:error, :closed}
  end

  test "ping" do
    c = identified() |> Client.send_message("ping")

    assert Client.receive_message!(c) == %{"type" => "pong"}
  end

  if Servers.go?() do
    @tag skip: "The Go server fails to decode a client time with a fraction and answers 0."
  end

  test "time returns the client time as sent, with the server time" do
    client_time = 1_765_539_000_123.456
    c = identified() |> Client.send_message("time", %{"client_time" => client_time})

    assert %{"type" => "time", "client_time" => ^client_time, "server_time" => server_time} =
             Client.receive_message!(c)

    assert_in_delta server_time, System.os_time(:millisecond), 5000
  end

  test "config" do
    c = identified() |> Client.send_message("config")

    assert %{"type" => "config", "config" => config} = Client.receive_message!(c)

    assert %{"player" => %{"speed" => %{"default" => _}}, "movingCycle" => %{"knife" => _}} =
             config
  end

  test "the room tells the nickname updated with user_info" do
    c1 =
      identified()
      |> Client.send_message("user_info", %{"user_info" => %{"nickname" => "renamed"}})
      |> Client.enter("TEST", @stage_id, false)

    assert Client.receive_message!(c1)["type"] == "room"

    c2 = identified(2) |> Client.enter("TEST", @stage_id, false)

    assert %{"type" => "room", "room" => room} = Client.receive_message!(c2)
    assert room["id"] == "TEST"
    assert room["stage_id"] == @stage_id
    assert room["clients"] == [%{"id" => c1.id, "user_info" => %{"nickname" => "renamed"}}]
  end

  test "a message with to is relayed only to that client" do
    c1 = entered("TEST")
    c2 = entered("TEST", 2)
    assert Client.receive_message!(c1)["type"] == "enter"
    c3 = entered("TEST")
    assert Client.receive_message!(c1)["type"] == "enter"
    assert Client.receive_message!(c2)["type"] == "enter"

    Client.send_message(c1, "offer", %{"room_id" => "TEST", "to" => c2.id, "description" => "sdp"})

    assert %{"type" => "offer", "from" => from, "description" => "sdp"} =
             Client.receive_message!(c2)

    assert from == c1.id
    assert Client.receive_message(c3, 100) == {:error, :timeout}
  end

  test "a message for another room is not relayed" do
    c1 = entered("TEST1")
    c2 = entered("TEST2")

    Client.send_message(c1, "offer", %{"room_id" => "TEST2", "to" => c2.id})

    assert Client.receive_message(c2, 100) == {:error, :timeout}
  end

  test "entering another room leaves the current one" do
    c1 = entered("TEST1")
    c2 = entered("TEST1", 2)
    assert Client.receive_message!(c1)["type"] == "enter"

    Client.enter(c1, "TEST2", @stage_id, false)
    assert Client.receive_message!(c1)["type"] == "room"

    wait_msec(100)

    assert Admin.room_client_ids("TEST1") == [c2.id]
    assert Admin.room_client_ids("TEST2") == [c1.id]
  end

  test "a room ID longer than 26 characters is forbidden" do
    c = identified() |> Client.enter(String.duplicate("A", 27), @stage_id, false)

    assert Client.receive_message!(c)["type"] == "forbidden"
  end

  test "a matching room left with one client is ended" do
    c1 = identified() |> Client.match(@stage_id)
    assert Client.receive_message!(c1)["type"] == "match_waiting"

    c2 = identified(2) |> Client.match(@stage_id)
    %{"type" => "match", "room_id" => room_id} = Client.receive_message!(c2)
    assert Client.receive_message!(c1)["room_id"] == room_id

    Client.enter(c1, room_id, @stage_id, true)
    assert Client.receive_message!(c1)["type"] == "room"
    Client.enter(c2, room_id, @stage_id, true)
    assert Client.receive_message!(c2)["type"] == "room"
    assert Client.receive_message!(c1)["type"] == "enter"

    Client.disconnect(c2)

    assert Client.receive_message!(c1)["type"] == "match_finish"

    wait_msec(100)

    assert Admin.room_ids() == []
    assert Admin.match_stage_ids() == []
  end
end
