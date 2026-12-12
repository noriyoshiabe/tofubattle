defmodule TofuTest.Client do
  @moduledoc """
  A WebSocket client that speaks the same protocol as the frontend.

  The connection is owned by the calling process, so incoming messages land in
  its mailbox. This lets tests use plain `receive`, and lets one process drive
  several clients at once. From iex, the same functions work by hand:

      iex> c = Client.new() |> Client.connect("localhost:8080") |> Client.identify()
      iex> c |> Client.enter("ROOM", "Space", false) |> Client.receive_message()
  """

  defstruct [:id, :nickname, :conn, :stream]

  @type t :: %__MODULE__{
          id: String.t(),
          nickname: String.t(),
          conn: pid() | nil,
          stream: reference() | nil
        }

  @default_timeout 1000

  def new(id \\ random_id(), nickname \\ random_nickname()) do
    %__MODULE__{id: id, nickname: nickname}
  end

  @doc """
  Connects to `server` given as "host:port".
  """
  def connect(%__MODULE__{conn: nil} = client, server) do
    [host, port] = String.split(server, ":")

    # gun reconnects on its own by default. A test has to see a disconnection
    # made by the server, so retries are turned off.
    {:ok, conn} = :gun.open(String.to_charlist(host), String.to_integer(port), %{retry: 0})
    {:ok, _protocol} = :gun.await_up(conn)

    # Browsers always send Origin, and the Go server refuses a handshake
    # without it.
    headers = [{"user-agent", "Tofu Test Client"}, {"origin", "http://#{server}"}]
    stream = :gun.ws_upgrade(conn, ~c"/ws", headers)

    receive do
      {:gun_upgrade, ^conn, ^stream, ["websocket"], _headers} ->
        :ok

      {:gun_response, ^conn, ^stream, _fin, status, _headers} ->
        raise "[#{client.id}] WebSocket upgrade failed with status #{status}."
    after
      @default_timeout -> raise "[#{client.id}] WebSocket upgrade timed out."
    end

    %{client | conn: conn, stream: stream}
  end

  def disconnect(%__MODULE__{conn: conn} = client) when is_pid(conn) do
    :gun.close(conn)
    %{client | conn: nil, stream: nil}
  end

  def send_message(%__MODULE__{conn: conn, stream: stream} = client, type, fields \\ %{})
      when is_pid(conn) do
    message = Map.merge(fields, %{"type" => type, "from" => client.id})
    :ok = :gun.ws_send(conn, stream, {:text, JSON.encode!(message)})
    client
  end

  def identify(client) do
    send_message(client, "identify", %{"user_info" => %{"nickname" => client.nickname}})
  end

  def enter(client, room_id, stage_id, matching) do
    send_message(client, "enter", %{
      "room_id" => room_id,
      "stage_id" => stage_id,
      "matching" => matching
    })
  end

  def leave(client, room_id) do
    send_message(client, "leave", %{"room_id" => room_id})
  end

  def match(client, stage_id) do
    send_message(client, "match", %{"stage_id" => stage_id})
  end

  @doc """
  Waits for the next message to `client`.

  Returns `{:ok, message}`, `{:error, :timeout}`, or `{:error, :closed}` when
  the server has closed the connection.
  """
  def receive_message(%__MODULE__{conn: conn, stream: stream}, timeout \\ @default_timeout) do
    receive do
      {:gun_ws, ^conn, ^stream, {:text, data}} -> {:ok, JSON.decode!(data)}
      {:gun_ws, ^conn, ^stream, {:close, _code, _reason}} -> {:error, :closed}
      {:gun_down, ^conn, _protocol, _reason, _streams} -> {:error, :closed}
    after
      timeout -> {:error, :timeout}
    end
  end

  def receive_message!(client, timeout \\ @default_timeout) do
    case receive_message(client, timeout) do
      {:ok, message} -> message
      {:error, reason} -> raise "[#{client.id}] receive_message failed: #{reason}"
    end
  end

  defp random_id, do: random_base36(8)

  defp random_nickname, do: "user-" <> random_base36(8)

  defp random_base36(length) do
    for _ <- 1..length, into: "", do: <<Enum.random(~c"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ")>>
  end
end
