defmodule Tofu.TURN.StreamHandler do
  @moduledoc """
  A TURN connection over TCP or TLS (RFC 8656, 3.1). The handler options are
  the transport, `:tcp` or `:tls`.

  The stream carries STUN messages and ChannelData one after another. They are
  told apart by their first bytes, STUN starting with the bits `00` and having
  the magic cookie, and ChannelData starting with a channel number from 0x4000
  to 0x4FFF. Each says its own length, ChannelData being padded to 4 bytes
  (RFC 8656, 12.5). Anything else ends the connection, since the stream can no
  longer be followed.
  """

  use ThousandIsland.Handler

  alias Tofu.TURN.Client

  # A client with an allocation sends a Refresh every few minutes, even when
  # its peers are quiet: browsers refresh permissions every 4 minutes and
  # allocations a minute before their 10-minute lifetime.
  @read_timeout 15 * 60_000

  @impl ThousandIsland.Handler
  def handle_connection(socket, transport) do
    {:ok, address} = ThousandIsland.Socket.peername(socket)
    client = %Client{transport: transport, address: address, socket: socket, owner: self()}
    {:continue, {client, <<>>}, {:persistent, @read_timeout}}
  end

  @impl ThousandIsland.Handler
  def handle_data(data, _socket, {client, buffer}) do
    case handle_frames(buffer <> data, client) do
      {:ok, rest} -> {:continue, {client, rest}}
      :error -> {:close, {client, <<>>}}
    end
  end

  defp handle_frames(buffer, client) do
    case frame_size(buffer) do
      {:ok, size} when byte_size(buffer) >= size ->
        <<frame::binary-size(^size), rest::binary>> = buffer
        Tofu.TURN.handle(frame, client)
        handle_frames(rest, client)

      :error ->
        :error

      _incomplete ->
        {:ok, buffer}
    end
  end

  defp frame_size(<<0::2, _::14, length::16, 0x2112A442::32, _::binary>>)
       when rem(length, 4) == 0,
       do: {:ok, 20 + length}

  defp frame_size(<<number::16, length::16, _::binary>>) when number in 0x4000..0x4FFF,
    do: {:ok, 4 + length + rem(4 - rem(length, 4), 4)}

  defp frame_size(buffer) when byte_size(buffer) < 4, do: :incomplete
  defp frame_size(<<0::2, _::bitstring>> = buffer) when byte_size(buffer) < 8, do: :incomplete
  defp frame_size(_buffer), do: :error
end
