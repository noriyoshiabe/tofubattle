defmodule Tofu.Listeners do
  @moduledoc """
  The HTTP listeners.

  With `PORT=443`, the server answers HTTPS with the certificate in
  `SSL_CERTIFICATE` and `SSL_CERTIFICATE_KEY`, and HTTP on port 80 redirects
  to HTTPS. Port 443 also answers TURN over TLS, for the connections that ask
  for `TURN_HOST` (see `Tofu.TLSRouter`), so the certificate has to cover that
  name too. Otherwise it answers HTTP on `PORT`.

  TURN over TCP is answered on `STUN_PORT`, the port of STUN and TURN over UDP.

  The connection count for the metrics cron is served on `WS_STAT_PORT`
  (9090), only to the machine itself.

  Each listener sets `num_acceptors`, which defaults to 100. An acceptor only
  accepts a connection and hands it to a process of its own, so the count does
  not limit how many connections a listener holds (that is `num_acceptors`
  times `num_connections`, which defaults to 16,384). It limits only how many
  connections are accepted at the same moment, and a few acceptors keep up on
  this server's two vCPUs. The default would start 400 acceptors, each with a
  connection supervisor, for nothing but memory.
  """

  # Bandit logs a request it cannot parse as HTTP at error level, and the
  # public ports get a steady stream of them from scanners that try other
  # protocols (TLS on port 80, RTSP, SIP, RDP and so on). Each one would set off
  # the error log alert. Browsers do not send such requests, so they are not
  # logged at all. Exceptions raised in the plugs are still logged.
  @public_http_options [log_protocol_errors: false]

  def child_specs do
    port = Application.fetch_env!(:tofu, :port)

    main =
      if port == 443 do
        [
          {
            Bandit,
            # :ssl logs a TLS alert at notice level for every client that
            # speaks something else to port 443, such as scanners sending plain
            # HTTP. Those are not worth keeping.
            plug: Tofu.Router,
            scheme: :https,
            port: 443,
            certfile: Application.fetch_env!(:tofu, :ssl_certificate),
            keyfile: Application.fetch_env!(:tofu, :ssl_certificate_key),
            http_options: @public_http_options,
            thousand_island_options: [
              num_acceptors: 10,
              handler_module: Tofu.TLSRouter,
              transport_options: [log_level: :warning]
            ]
          },
          Supervisor.child_spec(
            {Bandit,
             plug: Tofu.HTTPSRedirect,
             port: 80,
             http_options: @public_http_options,
             thousand_island_options: [num_acceptors: 2]},
            id: :http_redirect
          )
        ]
      else
        [{Bandit, plug: Tofu.Router, port: port, thousand_island_options: [num_acceptors: 10]}]
      end

    stat =
      Supervisor.child_spec(
        {Bandit,
         plug: Tofu.WSStat,
         port: Application.fetch_env!(:tofu, :ws_stat_port),
         ip: :loopback,
         thousand_island_options: [num_acceptors: 1]},
        id: :ws_stat
      )

    turn_tcp =
      Supervisor.child_spec(
        {ThousandIsland,
         port: Application.fetch_env!(:tofu, :stun_port),
         handler_module: Tofu.TURN.StreamHandler,
         handler_options: :tcp,
         num_acceptors: 2},
        id: :turn_tcp
      )

    main ++ [turn_tcp, stat]
  end
end
