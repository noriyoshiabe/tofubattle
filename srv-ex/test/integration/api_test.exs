defmodule TofuTest.APITest do
  use TofuTest.IntegrationCase

  alias TofuTest.HTTP

  test "GET /api/status" do
    assert %{"app" => "OK", "stun" => "OK"} = HTTP.get_json!("/api/status")
  end

  test "GET /api/config" do
    assert %{"config" => %{"autoFire" => %{"interval" => _}}} = HTTP.get_json!("/api/config")
  end

  test "GET /api/rooms/:room_id for a room that does not exist" do
    assert HTTP.get_json!("/api/rooms/NOROOM") == %{
             "id" => "NOROOM",
             "stage_id" => nil,
             "no_vacancy" => false,
             "forbidden" => false,
             "clients" => []
           }
  end

  test "GET /api/rooms/:room_id lists the clients in ID order" do
    clients =
      for nickname <- ["a", "b", "c", "d"] do
        c =
          Client.new("C#{System.unique_integer([:positive])}", nickname)
          |> Client.connect(Servers.address(1))
          |> Client.identify()
          |> Client.enter("TEST", "Wok", false)

        assert Client.receive_message!(c)["type"] == "room"
        c
      end

    wait_msec(100)

    expected_clients =
      clients
      |> Enum.sort_by(& &1.id)
      |> Enum.map(&%{"id" => &1.id, "user_info" => %{"nickname" => &1.nickname}})

    assert HTTP.get_json!("/api/rooms/TEST") == %{
             "id" => "TEST",
             "stage_id" => "Wok",
             "no_vacancy" => true,
             "forbidden" => false,
             "clients" => expected_clients
           }
  end
end
