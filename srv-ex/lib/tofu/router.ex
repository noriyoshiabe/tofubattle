defmodule Tofu.Router do
  use Plug.Router

  plug Tofu.CORS
  plug :match
  plug :dispatch

  get "/ws" do
    args = %{ip_address: remote_ip(conn), user_agent: user_agent(conn)}

    # The frontend pings every 30 seconds, but browsers slow down timers in
    # background tabs, so idle connections are not closed by the server.
    conn
    |> WebSockAdapter.upgrade(Tofu.Socket, args, timeout: :infinity)
    |> halt()
  end

  forward "/api", to: Tofu.API.Router
  forward "/admin", to: Tofu.Admin.Router

  match _ do
    send_resp(conn, 404, "Not Found")
  end

  defp remote_ip(conn) do
    case get_req_header(conn, "x-forwarded-for") do
      [forwarded_for | _] -> forwarded_for |> String.split(",") |> hd() |> String.trim()
      [] -> conn.remote_ip |> :inet.ntoa() |> to_string()
    end
  end

  defp user_agent(conn) do
    case get_req_header(conn, "user-agent") do
      [user_agent | _] -> user_agent
      [] -> ""
    end
  end
end
