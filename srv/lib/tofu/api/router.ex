defmodule Tofu.API.Router do
  @moduledoc """
  The HTTP API for the frontend.
  """

  use Plug.Router

  require Logger

  import Tofu.JSONResponse

  alias Tofu.Room
  alias Tofu.GCP.PubSub

  plug :match
  plug :dispatch

  # The frontend asks this when it cannot reach STUN, to tell whether STUN is
  # down or UDP is blocked on the client's side.
  get "/status" do
    send_json(conn, %{app: "OK", stun: if(stun_alive?(), do: "OK", else: "NG")})
  end

  # The STUN and TURN servers for RTCPeerConnection, with TURN credentials that
  # are new on every request.
  get "/ice-servers" do
    conn
    |> put_resp_header("cache-control", "no-store")
    |> send_json(%{iceServers: Tofu.TURN.ice_servers()})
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

  # Events sent by the frontend with sendBeacon, recorded to the Pub/Sub topic
  # given by ANALYTICS_LOG_TOPIC_ID when ANALYTICS_LOG_ENABLED=1. The fields
  # are the columns of the analytics_log table in BigQuery.
  post "/analytics" do
    case Application.fetch_env!(:tofu, :analytics_log_topic_id) do
      nil ->
        send_resp(conn, 200, "")

      topic_id ->
        case read_json(conn) do
          {:ok, %{} = info, conn} ->
            log = %{
              timestamp: System.os_time(:microsecond),
              event: info["event"],
              device_id: info["device_id"],
              url: info["url"],
              ip_address: Tofu.Router.remote_ip(conn),
              user_agent: Tofu.Router.user_agent(conn)
            }

            # `extra` is a JSON column, written from a string that holds JSON.
            log =
              if info["extra"], do: Map.put(log, :extra, JSON.encode!(info["extra"])), else: log

            PubSub.publish(topic_id, log)

            send_resp(conn, 200, "")

          {_result, _body, conn} ->
            send_resp(conn, 400, "")
        end
    end
  end

  match _ do
    send_resp(conn, 404, "Not Found")
  end

  defp stun_alive? do
    host = Application.fetch_env!(:tofu, :stun_host) |> String.to_charlist()
    port = Application.fetch_env!(:tofu, :stun_port)
    {:ok, socket} = :gen_udp.open(0, [:binary, active: false])

    try do
      with :ok <- :gen_udp.send(socket, host, port, Tofu.STUN.binding_request()),
           {:ok, _response} <- :gen_udp.recv(socket, 0, 1000) do
        true
      else
        error ->
          Logger.error("STUN did not answer.", error: inspect(error))
          false
      end
    after
      :gen_udp.close(socket)
    end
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
