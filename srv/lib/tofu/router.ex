defmodule Tofu.Router do
  use Plug.Router
  use Plug.ErrorHandler

  plug Tofu.AccessLog
  plug Tofu.CORS
  plug :match
  plug :dispatch

  get "/ws" do
    args = %{ip_address: remote_ip(conn), user_agent: user_agent(conn)}

    # Scanners send plain GETs to /ws. WebSockAdapter.upgrade/4 raises on
    # them, which would be logged as an error, so they get a 400 instead.
    case WebSockAdapter.UpgradeValidation.validate_upgrade(conn) do
      :ok ->
        # The frontend pings every 30 seconds, but browsers slow down timers in
        # background tabs, so idle connections are not closed by the server.
        conn
        |> WebSockAdapter.upgrade(Tofu.Socket, args, timeout: :infinity)
        |> halt()

      {:error, _reason} ->
        send_resp(conn, 400, "")
    end
  end

  forward "/api", to: Tofu.API.Router
  forward "/admin", to: Tofu.Admin.Router

  match _ do
    conn = Tofu.StaticFiles.call(conn, [])
    if conn.halted, do: conn, else: send_resp(conn, 404, "Not Found")
  end

  @impl Plug.ErrorHandler
  def handle_errors(conn, %{reason: _reason}) do
    if conn.status == 500 do
      Tofu.JSONResponse.send_json(conn, %{error: "InternalServerError"}, 500)
    else
      send_resp(conn, conn.status, "")
    end
  end

  @doc """
  The client's IP address, or the first address in `X-Forwarded-For` when a
  proxy is in front.
  """
  def remote_ip(conn) do
    case get_req_header(conn, "x-forwarded-for") do
      [forwarded_for | _] -> forwarded_for |> String.split(",") |> hd() |> String.trim()
      [] -> conn.remote_ip |> :inet.ntoa() |> to_string()
    end
  end

  def user_agent(conn) do
    case get_req_header(conn, "user-agent") do
      [user_agent | _] -> user_agent
      [] -> ""
    end
  end
end
