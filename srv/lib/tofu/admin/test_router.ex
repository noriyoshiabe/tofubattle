defmodule Tofu.Admin.TestRouter do
  @moduledoc """
  Endpoints that crash or load the server on purpose, to check that the
  monitoring alerts fire. They answer only with `ADMIN_TEST_ENABLED=1`.
  """

  use Plug.Router

  alias Tofu.Admin.Load

  plug :enabled
  plug :match
  plug :dispatch

  get "/crash" do
    crash(conn)
  end

  get "/busy" do
    Load.busy()
    send_resp(conn, 200, "")
  end

  get "/busy/cancel" do
    Load.cancel_busy()
    send_resp(conn, 200, "")
  end

  get "/pressure" do
    send_resp(conn, 200, Load.pressure())
  end

  get "/pressure/cancel" do
    send_resp(conn, 200, Load.cancel_pressure())
  end

  match _ do
    send_resp(conn, 404, "Not Found")
  end

  defp crash(_conn), do: raise("Oops!!")

  defp enabled(conn, _opts) do
    if Application.fetch_env!(:tofu, :admin_test_enabled) do
      conn
    else
      conn |> send_resp(404, "Not Found") |> halt()
    end
  end
end
