defmodule Tofu.Admin.Router do
  @moduledoc """
  The admin pages, behind Basic auth.

  The JSON keys are the field names of the Go server's structs. The integration
  tests read the server's state through these endpoints, so they are kept the
  same on both servers.
  """

  use Plug.Router

  import Tofu.JSONResponse

  alias Tofu.{Clients, Config, Matchmaker, Room}
  alias Tofu.Admin.{ConfigForm, HTML, Operation, Stat}

  plug :authenticate
  plug :match
  plug Plug.Parsers, parsers: [:urlencoded]
  plug :dispatch

  get "/clients" do
    {page, per} = pagination(conn)
    clients = Clients.list()

    send_pretty_json(conn, %{
      "Clients" => clients |> paginate(page, per) |> Enum.map(&client_json/1),
      "ClientCount" => length(clients),
      "Page" => page,
      "Per" => per
    })
  end

  get "/rooms" do
    {page, per} = pagination(conn)
    rooms = rooms() |> Enum.sort_by(& &1.created_at, DateTime)

    send_pretty_json(conn, %{
      "Rooms" => rooms |> paginate(page, per) |> Enum.map(&room_json/1),
      "RoomCount" => length(rooms),
      "Page" => page,
      "Per" => per
    })
  end

  get "/rooms/:room_id" do
    case Room.info(room_id) do
      nil -> send_pretty_json(conn, nil)
      room -> send_pretty_json(conn, room_json(room))
    end
  end

  get "/rooms/:room_id/clients" do
    clients =
      case Room.info(room_id) do
        nil -> []
        room -> room.clients |> Enum.map(& &1.id) |> Clients.get() |> Enum.map(&client_json/1)
      end

    send_pretty_json(conn, clients)
  end

  get "/match" do
    %{reception: reception, rooms: rooms} = Matchmaker.info()

    rooms_by_stage_id =
      rooms
      |> Enum.group_by(& &1.stage_id)
      |> Map.new(fn {stage_id, rooms} ->
        {stage_id, %{"Rooms" => match_rooms_json(rooms, 1, 10), "RoomCount" => length(rooms)}}
      end)

    send_pretty_json(conn, %{"Reception" => reception, "RoomsByStageID" => rooms_by_stage_id})
  end

  get "/match/:stage_id/rooms" do
    {page, per} = pagination(conn)
    rooms = Enum.filter(Matchmaker.info().rooms, &(&1.stage_id == stage_id))

    send_pretty_json(conn, %{
      "Rooms" => match_rooms_json(rooms, page, per),
      "RoomCount" => length(rooms),
      "Page" => page,
      "Per" => per
    })
  end

  get "/config" do
    send_html(conn, HTML.config(ConfigForm.fields(Config.get())))
  end

  post "/config" do
    Config.get() |> ConfigForm.apply(conn.body_params) |> Config.put() |> redirect_to_config(conn)
  end

  post "/config/reset" do
    Config.reset() |> redirect_to_config(conn)
  end

  get "/stat/vm" do
    send_html(conn, HTML.stat(Stat.vm()))
  end

  get "/stat/beam" do
    send_html(conn, HTML.stat(Stat.beam()))
  end

  get "/operation/reset" do
    Operation.reset()
    send_resp(conn, 200, "Disconnected every client and ended every room.")
  end

  get "/operation/killmyself" do
    Task.start(fn ->
      Process.sleep(1000)
      Operation.restart()
    end)

    send_resp(conn, 200, "I will kill myself after this response. Bye.")
  end

  forward "/test", to: Tofu.Admin.TestRouter

  match _ do
    send_resp(conn, 404, "Not Found")
  end

  defp send_html(conn, html) do
    conn
    |> put_resp_content_type("text/html")
    |> send_resp(200, html)
  end

  defp redirect_to_config(:ok, conn) do
    conn
    |> put_resp_header("location", "/admin/config")
    |> send_resp(303, "")
  end

  defp redirect_to_config({:error, reason}, conn) do
    send_resp(conn, 500, "Failed to save the config: #{inspect(reason)}")
  end

  defp authenticate(conn, _opts) do
    Plug.BasicAuth.basic_auth(conn,
      username: Application.fetch_env!(:tofu, :admin_user),
      password: Application.fetch_env!(:tofu, :admin_secret)
    )
  end

  defp rooms do
    Room.ids() |> Enum.map(&Room.info/1) |> Enum.reject(&is_nil/1)
  end

  # Rooms for matching are listed from the fewest clients, the order in which
  # the matchmaker tries them.
  defp match_rooms_json(rooms, page, per) do
    rooms
    |> Enum.sort_by(&{length(&1.client_ids), &1.id})
    |> paginate(page, per)
    |> Enum.map(&Room.info(&1.id))
    |> Enum.reject(&is_nil/1)
    |> Enum.map(&room_json/1)
  end

  defp pagination(conn) do
    conn = fetch_query_params(conn)

    {positive_integer(conn.query_params["page"], 1),
     positive_integer(conn.query_params["per"], 10)}
  end

  defp positive_integer(value, default) do
    case Integer.parse(value || "") do
      {n, ""} when n > 0 -> n
      _ -> default
    end
  end

  defp paginate(list, page, per), do: Enum.slice(list, (page - 1) * per, per)

  defp client_json(client) do
    match_info =
      %{"Waiting" => client.match_waiting, "StageID" => client.match_stage_id}
      |> Map.reject(fn {_key, value} -> value in [false, nil] end)

    %{
      "ID" => client.id,
      "DeviceID" => client.device_id,
      "RoomID" => client.room_id || "",
      "IPAddress" => client.ip_address,
      "UserAgent" => client.user_agent,
      "Connected" => client.connected_at,
      "UserInfo" => client.user_info,
      "MatchInfo" => match_info
    }
  end

  defp room_json(room) do
    %{
      "ID" => room.id,
      "StageID" => room.stage_id,
      "Created" => room.created_at,
      "ClientCount" => length(room.clients),
      "Matching" => room.matching,
      "AvailableAt" => room.available_at,
      "AloneAt" => room.alone_at
    }
  end
end
