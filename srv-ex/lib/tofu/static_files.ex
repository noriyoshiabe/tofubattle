defmodule Tofu.StaticFiles do
  @moduledoc """
  Serves the built frontend from `STATIC_DIR` when `STATIC_FILE_SERVE=1`, to
  run the frontend and the server from one place without CloudFront. A path
  without an extension is a route of the frontend, and gets index.html.
  """

  @behaviour Plug

  import Plug.Conn

  @impl true
  def init(opts), do: opts

  @impl true
  def call(conn, _opts) do
    case Application.fetch_env!(:tofu, :static_dir) do
      nil -> conn
      dir -> serve(conn, dir)
    end
  end

  defp serve(conn, dir) do
    if Path.extname(conn.request_path) == "" do
      conn
      |> put_resp_content_type("text/html")
      |> send_file(200, Path.join(dir, "index.html"))
      |> halt()
    else
      Plug.Static.call(conn, Plug.Static.init(at: "/", from: dir))
    end
  end
end
