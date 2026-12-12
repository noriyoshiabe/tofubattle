defmodule Tofu.TURN.Client do
  @moduledoc """
  The client side of a TURN connection: where its messages came from, and how
  to send back to it.

  Over UDP, `socket` is the server's UDP socket, shared by all the clients.
  Over TCP and TLS, it is the connection's `ThousandIsland.Socket`, and
  `owner` is the process handling the connection, which the allocation ends
  with (RFC 8656, 3.1).

  Any process can send on these sockets, so that an allocation sends to its
  client without going through the process that received from it.
  """

  @enforce_keys [:transport, :address, :socket]
  defstruct [:transport, :address, :socket, :owner]

  @doc """
  Identifies the allocation of the client: the transport and the client's
  address and port. The server's side of the 5-tuple (RFC 8656, 2) is one
  address and port per transport.
  """
  def five_tuple(%__MODULE__{transport: transport, address: address}), do: {transport, address}

  def send(%__MODULE__{transport: :udp, address: {ip, port}, socket: socket}, data) do
    :gen_udp.send(socket, ip, port, data)
  end

  def send(%__MODULE__{socket: socket}, data), do: ThousandIsland.Socket.send(socket, data)

  @doc """
  Sends ChannelData, which is padded to 4 bytes over TCP and TLS, where the
  padding is how the receiver finds the next message in the stream (RFC 8656,
  12.5).
  """
  def send_channel_data(%__MODULE__{transport: transport} = client, number, data) do
    padding =
      if transport == :udp, do: 0, else: rem(4 - rem(byte_size(data), 4), 4)

    __MODULE__.send(client, [<<number::16, byte_size(data)::16>>, data, <<0::size(padding * 8)>>])
  end
end
