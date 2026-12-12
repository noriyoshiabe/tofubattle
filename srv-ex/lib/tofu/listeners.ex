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
          {Bandit,
           plug: Tofu.Router,
           scheme: :https,
           port: 443,
           certfile: Application.fetch_env!(:tofu, :ssl_certificate),
           keyfile: Application.fetch_env!(:tofu, :ssl_certificate_key)},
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
