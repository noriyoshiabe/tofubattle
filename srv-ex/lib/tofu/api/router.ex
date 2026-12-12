defmodule Tofu.API.Router do
  @moduledoc """
  The HTTP API for the frontend.
  """

  use Plug.Router

  require Logger

  import Tofu.JSONResponse

  alias Tofu.Room

  plug :match
  plug :dispatch

  get "/status" do
    send_json(conn, %{app: "OK"})
  end

  get "/config" do
    send_json(conn, %{config: Tofu.Config.get()})
  end

  # Tells the frontend whether it can join a room shared by URL.
  get "/rooms/:room_id" do
    response =
      case Room.info(room_id) do
        nil ->
          %{id: room_id, stage_id: nil, no_vacancy: false, forbidden: false, clients: []}

        room ->
          %{
            id: room_id,
            stage_id: room.stage_id,
            no_vacancy: length(room.clients) >= 4,
            forbidden: room.matching,
            clients: Enum.sort_by(room.clients, & &1.id)
          }
      end

    send_json(conn, response)
  end

  # Errors caught in the frontend, logged with the server's errors.
  post "/error" do
    case read_json(conn) do
      {:ok, %{"message" => message} = error, conn} when is_binary(message) ->
        Logger.error(message,
          context: inspect(error["context"]),
          service_context: inspect(error["serviceContext"])
        )

        send_resp(conn, 200, "")

      {_result, _body, conn} ->
        send_resp(conn, 400, "")
    end
  end

  # Events sent by the frontend with sendBeacon.
  post "/analytics" do
    case read_json(conn) do
      {:ok, %{}, conn} -> send_resp(conn, 200, "")
      {_result, _body, conn} -> send_resp(conn, 400, "")
    end
  end

  match _ do
    send_resp(conn, 404, "Not Found")
  end

  # sendBeacon posts JSON as text/plain, so the body is decoded whatever its
  # content type.
  defp read_json(conn) do
    {:ok, body, conn} = read_body(conn)

    case JSON.decode(body) do
      {:ok, json} -> {:ok, json, conn}
      {:error, error} -> {:error, error, conn}
    end
  end
end
