defmodule Tofu.Message do
  @moduledoc """
  Parses the WebSocket messages from clients and builds the ones to them.
  """

  @doc """
  Parses a message from a client. A valid message is a JSON object with
  non-empty `type` and `from`.
  """
  def parse(raw) do
    case JSON.decode(raw) do
      {:ok, %{"type" => type, "from" => from} = message}
      when is_binary(type) and type != "" and is_binary(from) and from != "" ->
        {:ok, message}

      _ ->
        :error
    end
  end

  def room(room_id, stage_id, clients) do
    encode(%{type: "room", room: %{id: room_id, stage_id: stage_id, clients: clients}})
  end

  def time(client_time) do
    encode(%{type: "time", client_time: client_time, server_time: System.os_time(:millisecond)})
  end

  def config(config), do: encode(%{type: "config", config: config})

  def match(room_id), do: encode(%{type: "match", room_id: room_id})

  def match_waiting, do: encode(%{type: "match_waiting"})

  def match_finish, do: encode(%{type: "match_finish"})

  def no_vacancy, do: encode(%{type: "no_vacancy"})

  def forbidden, do: encode(%{type: "forbidden"})

  def pong, do: encode(%{type: "pong"})

  defp encode(message), do: JSON.encode!(message)
end
