defmodule Tofu.TURN do
  @moduledoc """
  A STUN and TURN server (RFC 8489 and RFC 8656), for the clients that cannot
  reach their peers directly, such as behind a network that blocks UDP.

  The listeners (`Tofu.TURN.UDPServer` and `Tofu.TURN.StreamHandler`) hand
  every STUN message and ChannelData from a client to `handle/2`, which
  answers the client itself. Clients talk to the server over UDP, TCP or TLS,
  and the server relays to peers over UDP only: TCP relaying (RFC 6062) is not
  supported.

  The requests on allocations are authenticated with the long-term credential
  mechanism, with the credentials of `Tofu.TURN.Credentials`. Binding requests
  are answered to anyone, as a plain STUN server.

  Only IPv4 is relayed. Peers at private, loopback, link-local and other
  special-purpose addresses are refused, so that anyone with credentials,
  which the API hands out to anyone, cannot use the relay to reach the
  machine itself or the network behind it, such as the GCE metadata server at
  169.254.169.254.
  """

  import Bitwise

  require Logger

  alias Tofu.STUN
  alias Tofu.TURN.{Allocation, Client, Credentials}

  # RFC 8656, 3.2 and 7.2.
  @default_lifetime 600
  @max_lifetime 3600

  # Browsers make an allocation for each TURN URL of each RTCPeerConnection:
  # 9 for a player in a room of 4, with the three URLs of ice_servers/0, and 36
  # for 4 players behind one office's address.
  @max_allocations_per_ip 100

  @protocol_udp 17

  # The IPv4 special-purpose address blocks of RFC 6890 and its updates: this
  # network, private, shared (CGNAT), loopback, link-local, IETF protocol
  # assignments, the documentation networks, 6to4 relay anycast, benchmarking,
  # multicast, and reserved with the limited broadcast.
  @forbidden_networks [
    {{0, 0, 0, 0}, 8},
    {{10, 0, 0, 0}, 8},
    {{100, 64, 0, 0}, 10},
    {{127, 0, 0, 0}, 8},
    {{169, 254, 0, 0}, 16},
    {{172, 16, 0, 0}, 12},
    {{192, 0, 0, 0}, 24},
    {{192, 0, 2, 0}, 24},
    {{192, 88, 99, 0}, 24},
    {{192, 168, 0, 0}, 16},
    {{198, 18, 0, 0}, 15},
    {{198, 51, 100, 0}, 24},
    {{203, 0, 113, 0}, 24},
    {{224, 0, 0, 0}, 4},
    {{240, 0, 0, 0}, 4}
  ]

  @doc """
  Handles a packet from `client`, a STUN message or ChannelData, answering the
  client when there is something to answer. Anything else is ignored.
  """
  def handle(<<0::2, _::bitstring>> = packet, client) do
    case STUN.decode(packet) do
      {:ok, %STUN{class: :request} = request} ->
        handle_request(request, client)

      {:ok, %STUN{class: :indication, method: :send} = indication} ->
        handle_send(indication, client)

      _ ->
        :ok
    end
  end

  # ChannelData (RFC 8656, 12.4). The padding after the data, sent over TCP and
  # TLS, is ignored.
  def handle(<<number::16, length::16, data::binary-size(length), _padding::binary>>, client)
      when number in 0x4000..0x4FFF do
    if pid = Allocation.whereis_client(Client.five_tuple(client)) do
      Allocation.send_on_channel(pid, number, data)
    end

    :ok
  end

  def handle(_packet, _client), do: :ok

  @doc """
  Tells whether data may be relayed to a peer at `ip`.
  """
  def allowed_peer?(ip) do
    cond do
      ip == Application.fetch_env!(:tofu, :turn_external_ip) ->
        true

      tuple_size(ip) != 4 ->
        false

      # Only the tests turn this on, to relay to sockets on the same machine.
      Application.get_env(:tofu, :turn_loopback_peers, false) and elem(ip, 0) == 127 ->
        true

      true ->
        not Enum.any?(@forbidden_networks, &in_network?(ip, &1))
    end
  end

  @doc """
  The ICE servers for `RTCPeerConnection`, with new credentials. TURN over TLS
  is offered only when the server answers HTTPS on port 443, where it shares
  the port with the API.
  """
  def ice_servers do
    host = Application.fetch_env!(:tofu, :turn_host)
    port = Application.fetch_env!(:tofu, :stun_port)
    credentials = Credentials.issue()

    tls =
      if Application.fetch_env!(:tofu, :port) == 443,
        do: ["turns:#{host}:443?transport=tcp"],
        else: []

    [
      %{urls: ["stun:#{host}:#{port}"]},
      %{
        urls: ["turn:#{host}:#{port}?transport=udp", "turn:#{host}:#{port}?transport=tcp"] ++ tls,
        username: credentials.username,
        credential: credentials.credential
      }
    ]
  end

  defp handle_request(request, client) do
    {response, key} =
      case STUN.unknown_required_attributes(request) do
        [] -> process(request, client)
        unknown -> {STUN.error(request, 420, unknown_attributes: unknown), nil}
      end

    Client.send(client, STUN.encode(response, key))
  end

  defp process(%STUN{method: :binding} = request, client) do
    {STUN.success(request, xor_mapped_address: client.address), nil}
  end

  defp process(%STUN{method: method} = request, client)
       when method in [:allocate, :refresh, :create_permission, :channel_bind] do
    case authenticate(request) do
      {:ok, username, key} ->
        pid = Allocation.whereis_client(Client.five_tuple(client))
        {process(method, request, client, pid, username), key}

      {:error, response} ->
        {response, nil}
    end
  end

  defp process(request, _client), do: {STUN.error(request, 400), nil}

  defp process(:allocate, request, client, nil, username) do
    {ip, _port} = client.address

    cond do
      Credentials.expired?(username) ->
        challenge(request, 401)

      STUN.get(request, :requested_transport) == nil ->
        STUN.error(request, 400)

      STUN.get(request, :requested_transport) != @protocol_udp ->
        STUN.error(request, 442)

      STUN.get(request, :requested_address_family) not in [nil, 0x01] ->
        STUN.error(request, 440)

      Allocation.count_by_ip(ip) >= @max_allocations_per_ip ->
        STUN.error(request, 486)

      true ->
        opts = [
          client: client,
          username: username,
          transaction_id: request.transaction_id,
          lifetime: lifetime(request)
        ]

        with {:ok, pid} <- Allocation.start(opts),
             {:ok, info} <- call(fn -> Allocation.info(pid) end) do
          allocated(request, client, info.port, opts[:lifetime])
        else
          error ->
            Logger.error("TURN allocation failed.", error: inspect(error))
            STUN.error(request, 508)
        end
    end
  end

  # An Allocate request sent again over UDP, for a response that was lost, is
  # answered as the first one was (RFC 8656, 7.2).
  defp process(:allocate, request, client, pid, _username) do
    case call(fn -> Allocation.info(pid) end) do
      {:ok, %{transaction_id: id} = info} when id == request.transaction_id ->
        allocated(request, client, info.port, info.lifetime)

      _ ->
        STUN.error(request, 437)
    end
  end

  defp process(_method, request, _client, nil, _username), do: STUN.error(request, 437)

  defp process(method, request, _client, pid, username) do
    case call(fn -> Allocation.info(pid) end) do
      {:ok, %{username: ^username}} -> process_on(method, request, pid)
      {:ok, _info} -> STUN.error(request, 441)
      :error -> STUN.error(request, 437)
    end
  end

  defp process_on(:refresh, request, pid) do
    case lifetime(request) do
      0 ->
        call(fn -> Allocation.delete(pid) end)
        STUN.success(request, lifetime: 0)

      lifetime ->
        with {:ok, :ok} <- call(fn -> Allocation.refresh(pid, lifetime) end) do
          STUN.success(request, lifetime: lifetime)
        else
          :error -> STUN.error(request, 437)
        end
    end
  end

  defp process_on(:create_permission, request, pid) do
    peers = STUN.get_all(request, :xor_peer_address)

    cond do
      peers == [] or nil in peers ->
        STUN.error(request, 400)

      not Enum.all?(peers, fn {ip, _port} -> allowed_peer?(ip) end) ->
        STUN.error(request, 403)

      true ->
        ips = Enum.map(peers, fn {ip, _port} -> ip end)

        case call(fn -> Allocation.add_permissions(pid, ips) end) do
          {:ok, :ok} -> STUN.success(request)
          :error -> STUN.error(request, 437)
        end
    end
  end

  defp process_on(:channel_bind, request, pid) do
    number = STUN.get(request, :channel_number)
    peer = STUN.get(request, :xor_peer_address)

    cond do
      number not in 0x4000..0x4FFF or peer == nil ->
        STUN.error(request, 400)

      not allowed_peer?(elem(peer, 0)) ->
        STUN.error(request, 403)

      true ->
        case call(fn -> Allocation.bind_channel(pid, number, peer) end) do
          {:ok, :ok} -> STUN.success(request)
          {:ok, {:error, :conflict}} -> STUN.error(request, 400)
          :error -> STUN.error(request, 437)
        end
    end
  end

  defp handle_send(indication, client) do
    peer = STUN.get(indication, :xor_peer_address)
    data = STUN.get(indication, :data)
    pid = Allocation.whereis_client(Client.five_tuple(client))

    if pid && peer && data, do: Allocation.send_to_peer(pid, peer, data)
    :ok
  end

  defp allocated(request, client, port, lifetime) do
    STUN.success(request,
      xor_relayed_address: {Application.fetch_env!(:tofu, :turn_external_ip), port},
      lifetime: lifetime,
      xor_mapped_address: client.address
    )
  end

  # The long-term credential mechanism (RFC 8489, 9.2.4). A request without
  # MESSAGE-INTEGRITY is the client's first try, and is answered with the realm
  # and a nonce to sign the next one with.
  defp authenticate(request) do
    username = STUN.get(request, :username)
    realm = STUN.get(request, :realm)
    nonce = STUN.get(request, :nonce)

    cond do
      request.integrity == nil ->
        {:error, challenge(request, 401)}

      username == nil or realm == nil or nonce == nil ->
        {:error, STUN.error(request, 400)}

      not Credentials.valid_nonce?(nonce) ->
        {:error, challenge(request, 438)}

      realm != Credentials.realm() ->
        {:error, challenge(request, 401)}

      true ->
        key = Credentials.key(username)

        if STUN.valid_integrity?(request, key),
          do: {:ok, username, key},
          else: {:error, challenge(request, 401)}
    end
  end

  defp challenge(request, code) do
    STUN.error(request, code, realm: Credentials.realm(), nonce: Credentials.nonce())
  end

  # The client's lifetime is capped, and one below the default is raised to
  # it, except 0, which deletes the allocation in a Refresh (RFC 8656, 7.2 and
  # 7.3).
  defp lifetime(request) do
    case STUN.get(request, :lifetime) do
      0 when request.method == :refresh -> 0
      nil -> @default_lifetime
      seconds -> seconds |> min(@max_lifetime) |> max(@default_lifetime)
    end
  end

  # An allocation may end at any moment, such as when its lifetime runs out.
  # The request is then answered as if it had not been there.
  defp call(fun) do
    {:ok, fun.()}
  catch
    :exit, _ -> :error
  end

  defp in_network?(ip, {network, bits}) do
    mask = bnot((1 <<< (32 - bits)) - 1) &&& 0xFFFFFFFF
    (to_integer(ip) &&& mask) == (to_integer(network) &&& mask)
  end

  defp to_integer({a, b, c, d}), do: a <<< 24 ||| b <<< 16 ||| c <<< 8 ||| d
end
