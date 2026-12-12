defmodule Tofu.CORS do
  @moduledoc """
  Allows the frontend, served from another origin, to call the API.
  """

  @behaviour Plug

  import Plug.Conn

  @impl true
  def init(opts), do: opts

  @impl true
  def call(conn, _opts) do
    with [origin] <- get_req_header(conn, "origin"),
         true <- origin in Application.fetch_env!(:tofu, :allowed_origins) do
      conn =
        conn
        |> put_resp_header("access-control-allow-origin", origin)
        |> put_resp_header("access-control-allow-methods", "GET, POST")
        |> put_resp_header("access-control-allow-headers", "*")

      if conn.method == "OPTIONS", do: conn |> send_resp(200, "") |> halt(), else: conn
    else
      _ -> conn
    end
  end
end
