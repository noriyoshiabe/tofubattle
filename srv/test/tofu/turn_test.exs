defmodule Tofu.TURNTest do
  # The tests share the server's listeners and allocations.
  use ExUnit.Case, async: false

  alias Tofu.STUN
  alias Tofu.TURN.Credentials
  alias TofuTest.TURNClient

  @external_ip {192, 0, 2, 1}

  setup do
    for {_, pid, _, _} <- DynamicSupervisor.which_children(Tofu.TURN.AllocationSupervisor) do
      DynamicSupervisor.terminate_child(Tofu.TURN.AllocationSupervisor, pid)
    end

    :ok
  end

  defp server, do: {"localhost", Application.fetch_env!(:tofu, :stun_port)}

  defp allocate(transport, opts \\ []) do
    client = TURNClient.connect(transport, Keyword.get(opts, :server, server()), opts)
    %{username: username, credential: password} = Credentials.issue()
    {client, response} = TURNClient.allocate(client, username, password)
    assert response.class == :success
    on_exit(fn -> TURNClient.close(client) end)
    {client, STUN.get(response, :xor_relayed_address)}
  end

  # A UDP socket on the machine, standing for a peer on the Internet.
  defp open_peer do
    Application.put_env(:tofu, :turn_loopback_peers, true)
    on_exit(fn -> Application.delete_env(:tofu, :turn_loopback_peers) end)
    {:ok, socket} = :gen_udp.open(0, [:binary, active: false, ip: {127, 0, 0, 1}])
    {:ok, port} = :inet.port(socket)
    {socket, {{127, 0, 0, 1}, port}}
  end

  describe "Binding" do
    test "is answered over UDP and TCP without credentials" do
      for transport <- [:udp, :tcp] do
        client = TURNClient.connect(transport, server())
        response = TURNClient.request(client, :binding)
        assert response.class == :success
        assert {{127, 0, 0, 1}, _port} = STUN.get(response, :xor_mapped_address)
        TURNClient.close(client)
      end
    end
  end

  describe "Allocate" do
    test "is challenged with the realm and a nonce, then allocates a relayed address" do
      client = TURNClient.connect(:udp, server())
      response = TURNClient.request(client, :allocate, requested_transport: 17)

      assert response.class == :error
      assert STUN.get(response, :error_code) == 401
      assert STUN.get(response, :realm) == "tofu"
      assert Credentials.valid_nonce?(STUN.get(response, :nonce))

      %{username: username, credential: password} = Credentials.issue()
      {client, response} = TURNClient.allocate(client, username, password)

      assert response.class == :success
      assert STUN.valid_integrity?(response, client.key)
      assert {@external_ip, port} = STUN.get(response, :xor_relayed_address)
      assert port in Application.fetch_env!(:tofu, :turn_relay_ports)
      assert STUN.get(response, :lifetime) == 600
      assert {{127, 0, 0, 1}, _port} = STUN.get(response, :xor_mapped_address)
    end

    test "is refused with a wrong password or expired credentials" do
      client = TURNClient.connect(:udp, server())
      %{username: username} = Credentials.issue()
      {_client, response} = TURNClient.allocate(client, username, "wrong")
      assert STUN.get(response, :error_code) == 401

      %{username: username, credential: password} =
        Credentials.issue(System.os_time(:second) - 3601)

      {_client, response} = TURNClient.allocate(client, username, password)
      assert STUN.get(response, :error_code) == 401
    end

    test "is refused for a transport other than UDP and for IPv6" do
      %{username: username, credential: password} = Credentials.issue()
      client = TURNClient.connect(:udp, server())

      {_client, response} =
        TURNClient.allocate(client, username, password, requested_transport: 6)

      assert STUN.get(response, :error_code) == 442

      {_client, response} =
        TURNClient.allocate(client, username, password,
          requested_transport: 17,
          requested_address_family: 0x02
        )

      assert STUN.get(response, :error_code) == 440
    end

    test "is refused with unknown comprehension-required attributes" do
      client = TURNClient.connect(:udp, server())
      # DONT-FRAGMENT
      response =
        TURNClient.request(client, :allocate, [{:requested_transport, 17}, {0x001A, <<>>}])

      assert STUN.get(response, :error_code) == 420
      assert STUN.get(response, :unknown_attributes) == <<0x001A::16>>
    end

    test "sent again with the same transaction ID gets the same answer, another one 437" do
      {client, relayed} = allocate(:udp)
      %{transaction_id: id} = Tofu.TURN.Allocation.info(allocation_of(client))

      attributes = [
        requested_transport: 17,
        username: client.username,
        realm: client.realm,
        nonce: client.nonce
      ]

      TURNClient.send_raw(
        client,
        STUN.encode(STUN.request(:allocate, attributes, id), client.key)
      )

      assert {:stun, response} = TURNClient.receive_packet(client)
      assert response.class == :success
      assert STUN.get(response, :xor_relayed_address) == relayed

      response = TURNClient.request(client, :allocate, requested_transport: 17)
      assert STUN.get(response, :error_code) == 437
    end

    test "is limited to 100 allocations per client IP" do
      for _ <- 1..100, do: allocate(:udp)

      client = TURNClient.connect(:udp, server())
      %{username: username, credential: password} = Credentials.issue()
      {_client, response} = TURNClient.allocate(client, username, password)
      assert STUN.get(response, :error_code) == 486
    end
  end

  describe "Refresh" do
    test "keeps the allocation, and deletes it with a lifetime of 0" do
      {client, {_, port}} = allocate(:udp)

      response = TURNClient.request(client, :refresh, lifetime: 1200)
      assert response.class == :success
      assert STUN.get(response, :lifetime) == 1200

      response = TURNClient.request(client, :refresh, lifetime: 0)
      assert response.class == :success
      assert STUN.get(response, :lifetime) == 0
      assert Tofu.TURN.Allocation.whereis_relay(port) == nil

      response = TURNClient.request(client, :refresh)
      assert STUN.get(response, :error_code) == 437
    end

    test "by another user is refused with 441, even after the first user's credentials expired" do
      {client, _relayed} = allocate(:udp)

      %{username: username, credential: password} =
        Credentials.issue(System.os_time(:second) - 3601)

      other = %{
        client
        | username: username,
          key: :crypto.hash(:md5, [username, ":tofu:", password])
      }

      response = TURNClient.request(other, :refresh)
      assert STUN.get(response, :error_code) == 441
    end

    test "with a stale nonce is answered with 438 and a new nonce" do
      {client, _relayed} = allocate(:udp)
      stale = Credentials.nonce(System.os_time(:second) - 25 * 3600)

      response = TURNClient.request(%{client | nonce: stale}, :refresh)
      assert STUN.get(response, :error_code) == 438
      assert Credentials.valid_nonce?(STUN.get(response, :nonce))
    end
  end

  describe "CreatePermission" do
    test "is refused for private, loopback and link-local peers" do
      {client, _relayed} = allocate(:udp)

      for ip <- [{127, 0, 0, 1}, {10, 1, 2, 3}, {192, 168, 0, 1}, {169, 254, 169, 254}] do
        response = TURNClient.request(client, :create_permission, xor_peer_address: {ip, 5000})
        assert STUN.get(response, :error_code) == 403
      end

      response =
        TURNClient.request(client, :create_permission, xor_peer_address: {{8, 8, 8, 8}, 5000})

      assert response.class == :success
    end
  end

  describe "relaying to a peer" do
    for transport <- [:udp, :tcp] do
      test "over #{transport}, with Send and Data indications and with a channel" do
        {client, {_, relay_port}} = allocate(unquote(transport))
        {peer, peer_address} = open_peer()

        # Without a permission, nothing is relayed either way.
        TURNClient.send_indication(client, peer_address, "dropped")
        assert {:error, :timeout} = :gen_udp.recv(peer, 0, 100)
        :ok = :gen_udp.send(peer, {127, 0, 0, 1}, relay_port, "dropped")
        assert {:error, :timeout} = TURNClient.receive_packet(client, 100)

        response = TURNClient.request(client, :create_permission, xor_peer_address: peer_address)
        assert response.class == :success

        TURNClient.send_indication(client, peer_address, "to peer")
        assert {:ok, {_, ^relay_port, "to peer"}} = :gen_udp.recv(peer, 0, 1000)

        :ok = :gen_udp.send(peer, {127, 0, 0, 1}, relay_port, "to client")
        assert {:stun, indication} = TURNClient.receive_packet(client)
        assert indication.class == :indication
        assert indication.method == :data
        assert STUN.get(indication, :xor_peer_address) == peer_address
        assert STUN.get(indication, :data) == "to client"

        response =
          TURNClient.request(client, :channel_bind,
            channel_number: 0x4001,
            xor_peer_address: peer_address
          )

        assert response.class == :success

        TURNClient.send_channel_data(client, 0x4001, "odd")
        assert {:ok, {_, ^relay_port, "odd"}} = :gen_udp.recv(peer, 0, 1000)

        :ok = :gen_udp.send(peer, {127, 0, 0, 1}, relay_port, "back")
        assert {:channel_data, 0x4001, "back"} = TURNClient.receive_packet(client)
      end
    end

    test "a channel bound to one peer cannot be bound to another" do
      {client, _relayed} = allocate(:udp)

      response =
        TURNClient.request(client, :channel_bind,
          channel_number: 0x4001,
          xor_peer_address: {{8, 8, 8, 8}, 5000}
        )

      assert response.class == :success

      response =
        TURNClient.request(client, :channel_bind,
          channel_number: 0x4001,
          xor_peer_address: {{8, 8, 4, 4}, 5000}
        )

      assert STUN.get(response, :error_code) == 400
    end
  end

  describe "relaying between two allocations" do
    test "is done inside the server, as if from the peer's relayed address" do
      {a, relayed_a} = allocate(:tcp)
      {b, relayed_b} = allocate(:udp)

      assert TURNClient.request(a, :channel_bind,
               channel_number: 0x4000,
               xor_peer_address: relayed_b
             ).class ==
               :success

      assert TURNClient.request(b, :create_permission, xor_peer_address: relayed_a).class ==
               :success

      TURNClient.send_channel_data(a, 0x4000, "from a")
      assert {:stun, indication} = TURNClient.receive_packet(b)
      assert STUN.get(indication, :xor_peer_address) == relayed_a
      assert STUN.get(indication, :data) == "from a"

      TURNClient.send_indication(b, relayed_a, "from b")
      assert {:channel_data, 0x4000, "from b"} = TURNClient.receive_packet(a)
    end
  end

  describe "TCP" do
    test "the allocation ends with the connection" do
      {client, {_, port}} = allocate(:tcp)
      pid = Tofu.TURN.Allocation.whereis_relay(port)
      ref = Process.monitor(pid)
      TURNClient.close(client)
      assert_receive {:DOWN, ^ref, :process, ^pid, _reason}
    end

    test "the connection is closed on bytes that are neither STUN nor ChannelData" do
      client = TURNClient.connect(:tcp, server())
      # The start of a TLS ClientHello, from a client speaking TLS to the TCP port.
      TURNClient.send_raw(client, <<0x16, 0x03, 0x01, 0x02, 0x00, 0x01, 0x00, 0x01, 0xFC>>)
      assert {:error, :closed} = :gen_tcp.recv(client.socket, 0, 1000)
    end
  end

  describe "TLS on the HTTPS port" do
    setup do
      dir = Path.join(System.tmp_dir!(), "tofu-test-tls")
      File.mkdir_p!(dir)
      certfile = Path.join(dir, "cert.pem")
      keyfile = Path.join(dir, "key.pem")

      unless File.exists?(certfile) do
        {_, 0} =
          System.cmd(
            "openssl",
            ~w(req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=localhost -keyout #{keyfile} -out #{certfile}),
            stderr_to_stdout: true
          )
      end

      Application.put_env(:tofu, :turn_host, "turn.localhost")
      on_exit(fn -> Application.put_env(:tofu, :turn_host, "localhost") end)

      start_supervised!(
        {Bandit,
         plug: Tofu.Router,
         scheme: :https,
         port: 0,
         certfile: certfile,
         keyfile: keyfile,
         startup_log: false,
         thousand_island_options: [handler_module: Tofu.TLSRouter]}
      )
      |> then(fn pid ->
        {:ok, {_ip, port}} = ThousandIsland.listener_info(pid)
        %{port: port}
      end)
    end

    test "is TURN for the TURN host name", %{port: port} do
      {client, _relayed} = allocate(:tls, server: {"localhost", port}, sni: "turn.localhost")
      response = TURNClient.request(client, :refresh)
      assert response.class == :success
    end

    test "is HTTPS for other names", %{port: port} do
      {:ok, socket} =
        :ssl.connect(~c"localhost", port, [
          :binary,
          active: false,
          verify: :verify_none,
          server_name_indication: ~c"localhost"
        ])

      :ok =
        :ssl.send(
          socket,
          "GET /api/config HTTP/1.1\r\nhost: localhost\r\nconnection: close\r\n\r\n"
        )

      assert {:ok, "HTTP/1.1 200 OK" <> _} = :ssl.recv(socket, 0, 1000)
      :ssl.close(socket)
    end
  end

  describe "GET /api/ice-servers" do
    test "gives STUN and TURN servers with credentials that the server accepts" do
      %{"iceServers" => [stun, turn]} = TofuTest.HTTP.get_json!("/api/ice-servers")
      port = Application.fetch_env!(:tofu, :stun_port)

      assert stun == %{"urls" => ["stun:localhost:#{port}"]}

      assert turn["urls"] == [
               "turn:localhost:#{port}?transport=udp",
               "turn:localhost:#{port}?transport=tcp"
             ]

      client = TURNClient.connect(:udp, server())
      {_client, response} = TURNClient.allocate(client, turn["username"], turn["credential"])
      assert response.class == :success
    end
  end

  defp allocation_of(%TURNClient{transport: transport, socket: socket}) do
    {:ok, {_ip, port}} = :inet.sockname(socket)
    Tofu.TURN.Allocation.whereis_client({transport, {{127, 0, 0, 1}, port}})
  end
end
