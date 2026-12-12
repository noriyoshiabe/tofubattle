defmodule TofuTest.TURNClient do
  @moduledoc """
  A TURN client over UDP, TCP or TLS, for the tests.

  Sockets are passive, and every function waits for what it expects, so that
  a test reads as the exchange it checks.
  """

  alias Tofu.STUN

  defstruct [:transport, :socket, :server, :username, :realm, :nonce, :key]

  @timeout 1000

  @doc """
  Connects to the server at `{host, port}`. Over TLS, `:sni` gives the host
  name to ask for.
  """
  def connect(transport, {host, port}, opts \\ []) do
    host = String.to_charlist(host)

    socket =
      case transport do
        :udp ->
          {:ok, socket} = :gen_udp.open(0, [:binary, active: false])
          socket

        :tcp ->
          {:ok, socket} = :gen_tcp.connect(host, port, [:binary, active: false])
          socket

        :tls ->
          {:ok, socket} =
            :ssl.connect(
              host,
              port,
              [
                :binary,
                active: false,
                verify: :verify_none,
                server_name_indication: Keyword.fetch!(opts, :sni) |> String.to_charlist()
              ],
              @timeout
            )

          socket
      end

    %__MODULE__{transport: transport, socket: socket, server: {host, port}}
  end

  def close(%__MODULE__{transport: :udp, socket: socket}), do: :gen_udp.close(socket)
  def close(%__MODULE__{transport: :tcp, socket: socket}), do: :gen_tcp.close(socket)
  def close(%__MODULE__{transport: :tls, socket: socket}), do: :ssl.close(socket)

  def send_raw(%__MODULE__{transport: :udp, socket: socket, server: {host, port}}, data),
    do: :ok = :gen_udp.send(socket, host, port, data)

  def send_raw(%__MODULE__{transport: :tcp, socket: socket}, data),
    do: :ok = :gen_tcp.send(socket, data)

  def send_raw(%__MODULE__{transport: :tls, socket: socket}, data),
    do: :ok = :ssl.send(socket, data)

  @doc """
  Receives the next STUN message, as `{:stun, message}`, or ChannelData, as
  `{:channel_data, number, data}`.
  """
  def receive_packet(client, timeout \\ @timeout) do
    with {:ok, packet} <- recv_packet(client, timeout) do
      case packet do
        <<number::16, length::16, data::binary-size(length), _::binary>>
        when number in 0x4000..0x4FFF ->
          {:channel_data, number, data}

        _ ->
          {:ok, message} = STUN.decode(packet)
          {:stun, message}
      end
    end
  end

  @doc """
  Sends a request, signed once the client has credentials, and returns the
  response.
  """
  def request(client, method, attributes \\ []) do
    attributes =
      if client.key,
        do: attributes ++ [username: client.username, realm: client.realm, nonce: client.nonce],
        else: attributes

    request = STUN.request(method, attributes)
    send_raw(client, STUN.encode(request, client.key))
    {:stun, %STUN{transaction_id: transaction_id} = response} = receive_packet(client)
    ^transaction_id = request.transaction_id
    response
  end

  @doc """
  Allocates a relayed address with the long-term credentials, after the first
  try without them that tells the realm and the nonce. Returns the client and
  the response.
  """
  def allocate(client, username, password, attributes \\ [requested_transport: 17]) do
    response = request(client, :allocate, attributes)
    401 = STUN.get(response, :error_code)

    client = %{
      client
      | username: username,
        realm: STUN.get(response, :realm),
        nonce: STUN.get(response, :nonce),
        key: :crypto.hash(:md5, [username, ":", STUN.get(response, :realm), ":", password])
    }

    {client, request(client, :allocate, attributes)}
  end

  def send_indication(client, peer, data) do
    indication = STUN.indication(:send, xor_peer_address: peer, data: data)
    send_raw(client, STUN.encode(indication))
  end

  def send_channel_data(client, number, data) do
    padding = if client.transport == :udp, do: 0, else: rem(4 - rem(byte_size(data), 4), 4)
    send_raw(client, <<number::16, byte_size(data)::16, data::binary, 0::size(padding * 8)>>)
  end

  defp recv_packet(%__MODULE__{transport: :udp, socket: socket}, timeout) do
    with {:ok, {_host, _port, packet}} <- :gen_udp.recv(socket, 0, timeout), do: {:ok, packet}
  end

  # Over TCP and TLS, the first 4 bytes tell the size of the rest.
  defp recv_packet(%__MODULE__{} = client, timeout) do
    with {:ok, <<first::2, _::14, length::16>> = header} <- recv_stream(client, 4, timeout) do
      size =
        if first == 0,
          do: 16 + length,
          else: length + rem(4 - rem(length, 4), 4)

      with {:ok, rest} <- recv_stream(client, size, timeout), do: {:ok, header <> rest}
    end
  end

  defp recv_stream(_client, 0, _timeout), do: {:ok, <<>>}

  defp recv_stream(%__MODULE__{transport: :tcp, socket: socket}, size, timeout),
    do: :gen_tcp.recv(socket, size, timeout)

  defp recv_stream(%__MODULE__{transport: :tls, socket: socket}, size, timeout),
    do: :ssl.recv(socket, size, timeout)
end
