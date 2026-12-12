defmodule Tofu.TURN.Allocation do
  @moduledoc """
  A TURN allocation (RFC 8656): a UDP port on the server that relays between a
  client and its peers, with the permissions and channels the client has
  installed on it.

  Each allocation is registered in `Tofu.TURN.Registry` under its client's
  5-tuple and under its relay port. The registry is node-local on purpose: an
  allocation is bound to a socket on this machine, so it is never looked up
  from another node.

  Data to a peer at the server's own external address is handed to the
  allocation on that relay port instead of being sent. On GCE, the external
  address is not on the machine's network interface, and sending to it would
  have to hairpin through the NAT at the edge of the VPC.
  """

  use GenServer, restart: :temporary

  require Logger

  alias Tofu.TURN.Client

  @registry Tofu.TURN.Registry

  # RFC 8656, 9 and 12.
  @permission_lifetime_ms 300_000
  @channel_lifetime_ms 600_000

  @port_attempts 20

  def start(opts) do
    DynamicSupervisor.start_child(Tofu.TURN.AllocationSupervisor, {__MODULE__, opts})
  end

  def start_link(opts), do: GenServer.start_link(__MODULE__, opts)

  def whereis_client(five_tuple), do: lookup({:client, five_tuple})

  def whereis_relay(port), do: lookup({:relay, port})

  @doc """
  Counts the allocations of the clients at `ip`, over any transport.
  """
  def count_by_ip(ip) do
    Registry.select(@registry, [
      {{{:client, :_}, :_, :"$1"}, [{:==, :"$1", {:const, ip}}], [true]}
    ])
    |> length()
  end

  @doc """
  Returns the allocation's username, relay port, remaining lifetime and the
  transaction ID of the Allocate request that made it.
  """
  def info(pid), do: GenServer.call(pid, :info)

  def refresh(pid, lifetime), do: GenServer.call(pid, {:refresh, lifetime})

  def delete(pid), do: GenServer.stop(pid, :normal)

  def add_permissions(pid, ips), do: GenServer.call(pid, {:add_permissions, ips})

  def bind_channel(pid, number, peer), do: GenServer.call(pid, {:bind_channel, number, peer})

  @doc """
  Relays data from the client to `peer`, from a Send indication.
  """
  def send_to_peer(pid, peer, data), do: send(pid, {:to_peer, peer, data})

  def send_on_channel(pid, number, data), do: send(pid, {:to_channel, number, data})

  @impl true
  def init(opts) do
    client = Keyword.fetch!(opts, :client)
    {ip, _port} = client.address

    with {:ok, socket, port} <- open_relay_socket(),
         {:ok, _} <- Registry.register(@registry, {:client, Client.five_tuple(client)}, ip),
         {:ok, _} <- Registry.register(@registry, {:relay, port}, nil) do
      if client.owner, do: Process.monitor(client.owner)

      state = %{
        client: client,
        username: Keyword.fetch!(opts, :username),
        transaction_id: Keyword.fetch!(opts, :transaction_id),
        socket: socket,
        port: port,
        external_ip: Application.fetch_env!(:tofu, :turn_external_ip),
        expiry: nil,
        timer: nil,
        permissions: %{},
        channels: %{},
        channel_by_peer: %{},
        bytes_to_peers: 0,
        bytes_to_client: 0
      }

      Logger.info("TURN allocation created.",
        client: format(client.address),
        transport: client.transport,
        relay_port: port
      )

      {:ok, schedule_expiry(state, Keyword.fetch!(opts, :lifetime))}
    else
      {:error, reason} -> {:stop, reason}
    end
  end

  @impl true
  def handle_call(:info, _from, state) do
    remaining = div(state.expiry - now(), 1000) |> max(0)

    {:reply,
     %{
       username: state.username,
       port: state.port,
       lifetime: remaining,
       transaction_id: state.transaction_id
     }, state}
  end

  def handle_call({:refresh, lifetime}, _from, state) do
    {:reply, :ok, schedule_expiry(state, lifetime)}
  end

  def handle_call({:add_permissions, ips}, _from, state) do
    expiry = now() + @permission_lifetime_ms
    permissions = Enum.reduce(ips, state.permissions, &Map.put(&2, &1, expiry))
    {:reply, :ok, %{state | permissions: permissions}}
  end

  # A channel is bound to one peer, and a peer to one channel. Binding the same
  # pair again refreshes it (RFC 8656, 12.2).
  def handle_call({:bind_channel, number, {ip, _} = peer}, _from, state) do
    bound_peer =
      case state.channels[number] do
        {bound, _expiry} -> bound
        nil -> nil
      end

    bound_number = state.channel_by_peer[peer]

    if bound_peer in [nil, peer] and bound_number in [nil, number] do
      now = now()

      state = %{
        state
        | channels: Map.put(state.channels, number, {peer, now + @channel_lifetime_ms}),
          channel_by_peer: Map.put(state.channel_by_peer, peer, number),
          permissions: Map.put(state.permissions, ip, now + @permission_lifetime_ms)
      }

      {:reply, :ok, state}
    else
      {:reply, {:error, :conflict}, state}
    end
  end

  @impl true
  def handle_info({:to_peer, {ip, _} = peer, data}, state) do
    if permitted?(state, ip),
      do: {:noreply, relay_to_peer(state, peer, data)},
      else: {:noreply, state}
  end

  def handle_info({:to_channel, number, data}, state) do
    case state.channels[number] do
      {peer, expiry} ->
        if expiry > now(),
          do: {:noreply, relay_to_peer(state, peer, data)},
          else: {:noreply, state}

      nil ->
        {:noreply, state}
    end
  end

  def handle_info({:udp, socket, ip, port, data}, %{socket: socket} = state) do
    {:noreply, relay_to_client(state, {ip, port}, data)}
  end

  def handle_info({:from_relay, peer, data}, state) do
    {:noreply, relay_to_client(state, peer, data)}
  end

  def handle_info({:udp_passive, socket}, %{socket: socket} = state) do
    :inet.setopts(socket, active: 100)
    {:noreply, state}
  end

  def handle_info(:expire, state), do: {:stop, :normal, state}

  def handle_info({:DOWN, _ref, :process, _pid, _reason}, state), do: {:stop, :normal, state}

  @impl true
  def terminate(_reason, state) do
    Logger.info("TURN allocation deleted.",
      client: format(state.client.address),
      transport: state.client.transport,
      relay_port: state.port,
      bytes_to_peers: state.bytes_to_peers,
      bytes_to_client: state.bytes_to_client
    )
  end

  defp relay_to_peer(state, {ip, port}, data) do
    if ip == state.external_ip do
      case whereis_relay(port) do
        nil -> :ok
        pid -> send(pid, {:from_relay, {state.external_ip, state.port}, data})
      end
    else
      :gen_udp.send(state.socket, ip, port, data)
    end

    %{state | bytes_to_peers: state.bytes_to_peers + byte_size(data)}
  end

  # Data from a peer without a permission is dropped (RFC 8656, 11.3). Data from
  # a peer with a channel goes as ChannelData, which is 36 bytes smaller than a
  # Data indication.
  defp relay_to_client(state, {ip, _} = peer, data) do
    if permitted?(state, ip) do
      case channel_to(state, peer) do
        nil ->
          indication = Tofu.STUN.indication(:data, xor_peer_address: peer, data: data)
          Client.send(state.client, Tofu.STUN.encode(indication))

        number ->
          Client.send_channel_data(state.client, number, data)
      end

      %{state | bytes_to_client: state.bytes_to_client + byte_size(data)}
    else
      state
    end
  end

  defp channel_to(state, peer) do
    with number when number != nil <- state.channel_by_peer[peer],
         {^peer, expiry} <- state.channels[number],
         true <- expiry > now() do
      number
    else
      _ -> nil
    end
  end

  defp permitted?(state, ip) do
    case state.permissions[ip] do
      nil -> false
      expiry -> expiry > now()
    end
  end

  defp schedule_expiry(state, lifetime) do
    if state.timer, do: Process.cancel_timer(state.timer)

    %{
      state
      | expiry: now() + lifetime * 1000,
        timer: Process.send_after(self(), :expire, lifetime * 1000)
    }
  end

  # Ports are picked at random from the range, so that a relayed address is
  # hard to guess.
  defp open_relay_socket do
    ports = Application.fetch_env!(:tofu, :turn_relay_ports)

    Enum.reduce_while(1..@port_attempts, {:error, :no_port}, fn _, acc ->
      port = Enum.random(ports)

      case :gen_udp.open(port, [:binary, active: 100]) do
        {:ok, socket} -> {:halt, {:ok, socket, port}}
        {:error, :eaddrinuse} -> {:cont, acc}
        {:error, reason} -> {:halt, {:error, reason}}
      end
    end)
  end

  defp lookup(key) do
    case Registry.lookup(@registry, key) do
      [{pid, _}] -> pid
      [] -> nil
    end
  end

  defp now, do: System.monotonic_time(:millisecond)

  defp format({ip, port}), do: "#{:inet.ntoa(ip)}:#{port}"
end
