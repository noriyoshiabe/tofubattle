defmodule Tofu.JSONResponse do
  @moduledoc false

  import Plug.Conn

  def send_json(conn, data, status \\ 200) do
    send_encoded_json(conn, JSON.encode!(data), status)
  end

  @doc """
  Sends indented JSON, for responses read in a browser.
  """
  def send_pretty_json(conn, data, status \\ 200) do
    # Elixir's JSON cannot indent, but Erlang's :json can. Encoding with JSON
    # first turns structs such as DateTime into plain JSON values.
    json = data |> JSON.encode!() |> :json.decode() |> :json.format()
    send_encoded_json(conn, json, status)
  end

  defp send_encoded_json(conn, json, status) do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(status, json)
  end
end
