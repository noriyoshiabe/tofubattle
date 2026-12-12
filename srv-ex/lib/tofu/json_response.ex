defmodule Tofu.JSONResponse do
  @moduledoc false

  import Plug.Conn

  def send_json(conn, data, status \\ 200) do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(status, JSON.encode!(data))
  end
end
