defmodule Tofu.Listeners do
  @moduledoc """
  The HTTP listeners.

  With `PORT=443`, the server answers HTTPS with the certificate in
  `SSL_CERTIFICATE` and `SSL_CERTIFICATE_KEY`, and HTTP on port 80 redirects
  to HTTPS. Otherwise it answers HTTP on `PORT`.

  The connection count for the metrics cron is served on `WS_STAT_PORT`
  (9090), only to the machine itself.
  """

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
            thousand_island_options: [transport_options: [log_level: :warning]]
          },
          Supervisor.child_spec({Bandit, plug: Tofu.HTTPSRedirect, port: 80}, id: :http_redirect)
        ]
      else
        [{Bandit, plug: Tofu.Router, port: port}]
      end

    stat =
      Supervisor.child_spec(
        {Bandit,
         plug: Tofu.WSStat, port: Application.fetch_env!(:tofu, :ws_stat_port), ip: :loopback},
        id: :ws_stat
      )

    main ++ [stat]
  end
end
