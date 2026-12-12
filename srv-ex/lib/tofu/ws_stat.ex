defmodule Tofu.WSStat do
  @moduledoc """
  Answers the number of WebSocket connections, read every minute by
  `ops/deploy/metrics.sh` and sent to Cloud Monitoring. The format is the Go
  server's.
  """

  use Plug.Router

  plug :match
  plug :dispatch

  get "/ws_stat" do
    send_resp(conn, 200, "ConnectionCount: #{Tofu.Clients.count()}\n")
  end

  match _ do
    send_resp(conn, 404, "Not Found")
  end
end
