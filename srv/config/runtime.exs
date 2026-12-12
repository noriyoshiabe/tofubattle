import Config

# The environment variables are the ones the Go server read, so that the env
# file on the production server can be reused.

defaults =
  case config_env() do
    # Tests use another port so that they can run while a dev server is up, and
    # a short matchmaking interval so that they do not wait for seconds.
    :test ->
      %{
        port: "4002",
        stun_port: "13478",
        ws_stat_port: "19090",
        match_interval: "50",
        admin_credential: "test",
        config_file: "tmp/test/config.json",
        allowed_origins: "",
        turn_secret: "test",
        # A documentation address rather than loopback, so that the tests
        # tell relaying inside the server, to the external address, from
        # relaying over sockets to peers on loopback.
        turn_external_ip: "192.0.2.1",
        turn_relay_port_min: "40000",
        turn_relay_port_max: "40999"
      }

    :dev ->
      %{
        port: "8080",
        stun_port: "3478",
        ws_stat_port: "9090",
        match_interval: "5000",
        admin_credential: "admin",
        config_file: "tmp/config.json",
        # The Vite dev server's default origin.
        allowed_origins: "http://localhost:5173",
        turn_secret: "dev",
        turn_external_ip: "127.0.0.1",
        turn_relay_port_min: "49152",
        turn_relay_port_max: "65535"
      }

    # The admin pages have no default credentials in production, so that a
    # missing setting stops the server from starting rather than opening them.
    :prod ->
      %{
        port: "8080",
        stun_port: "3478",
        ws_stat_port: "9090",
        match_interval: "5000",
        admin_credential: nil,
        config_file: "config.json",
        allowed_origins: "",
        turn_secret: nil,
        turn_external_ip: nil,
        turn_relay_port_min: "49152",
        turn_relay_port_max: "65535"
      }
  end

admin_credential = fn name ->
  System.get_env(name) || defaults.admin_credential ||
    raise "#{name} must be set for the admin pages."
end

# The Pub/Sub topic of a log, or nil when the log is not enabled.
log_topic_id = fn name ->
  if System.get_env(name <> "_ENABLED") == "1", do: System.fetch_env!(name <> "_TOPIC_ID")
end

relay_port = fn name, default -> System.get_env(name, default) |> String.to_integer() end

config :tofu,
  port: String.to_integer(System.get_env("PORT", defaults.port)),
  stun_port: String.to_integer(System.get_env("STUN_PORT", defaults.stun_port)),
  ws_stat_port: String.to_integer(System.get_env("WS_STAT_PORT", defaults.ws_stat_port)),
  ssl_certificate: System.get_env("SSL_CERTIFICATE"),
  ssl_certificate_key: System.get_env("SSL_CERTIFICATE_KEY"),
  acme_challenge_root: System.get_env("ACME_CHALLENGE_ROOT"),
  static_dir: if(System.get_env("STATIC_FILE_SERVE") == "1", do: System.fetch_env!("STATIC_DIR")),
  # Where /api/status sends a STUN request to check that STUN answers.
  stun_host: System.get_env("STUN_HOST", "localhost"),
  match_interval:
    String.to_integer(
      System.get_env("DEBUG_MATCH_REFRESH_INTERVAL_MSEC", defaults.match_interval)
    ),
  admin_user: admin_credential.("BASIC_AUTH_USER"),
  admin_secret: admin_credential.("BASIC_AUTH_SECRET"),
  config_file: System.get_env("CONFIG_FILE", defaults.config_file),
  admin_test_enabled: System.get_env("ADMIN_TEST_ENABLED") == "1",
  gcp_logging: System.get_env("GCP_LOGGING") == "1",
  session_log_topic_id: log_topic_id.("SESSION_LOG"),
  analytics_log_topic_id: log_topic_id.("ANALYTICS_LOG"),
  pubsub_project_id: System.get_env("PUBSUB_PROJECT_ID"),
  pubsub_emulator_host: System.get_env("PUBSUB_EMULATOR_HOST"),
  allowed_origins:
    System.get_env("ALLOWED_ORIGINS", defaults.allowed_origins) |> String.split(",", trim: true),
  # The host name in the TURN URLs handed to the frontend. On port 443, TLS
  # connections that ask for this name with SNI are TURN.
  turn_host: System.get_env("TURN_HOST", "localhost"),
  turn_secret:
    System.get_env("TURN_SECRET") || defaults.turn_secret ||
      raise("TURN_SECRET must be set for the TURN credentials."),
  turn_realm: System.get_env("TURN_REALM", "tofu"),
  # The address that the relayed addresses are given with. On GCE it is the
  # external IP, which the machine does not have on its network interface.
  turn_external_ip:
    (System.get_env("TURN_EXTERNAL_IP") || defaults.turn_external_ip ||
       raise("TURN_EXTERNAL_IP must be set for the TURN relayed addresses."))
    |> String.to_charlist()
    |> :inet.parse_ipv4strict_address()
    |> then(fn {:ok, address} -> address end),
  turn_relay_ports:
    relay_port.("TURN_RELAY_PORT_MIN", defaults.turn_relay_port_min)..relay_port.(
      "TURN_RELAY_PORT_MAX",
      defaults.turn_relay_port_max
    )

log_level =
  cond do
    System.get_env("DEBUG") == "1" -> :debug
    config_env() == :test -> :warning
    true -> :info
  end

config :logger, level: log_level
