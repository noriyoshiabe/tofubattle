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
        match_interval: "50",
        admin: "test",
        config_file: "tmp/test/config.json",
        allowed_origins: ""
      }

    :dev ->
      # The Vite dev server's default origin.
      %{
        port: "8080",
        match_interval: "5000",
        admin: "",
        config_file: "tmp/config.json",
        allowed_origins: "http://localhost:5173"
      }

    :prod ->
      %{
        port: "8080",
        match_interval: "5000",
        admin: "",
        config_file: "config.json",
        allowed_origins: ""
      }
  end

config :tofu,
  port: String.to_integer(System.get_env("PORT", defaults.port)),
  match_interval:
    String.to_integer(
      System.get_env("DEBUG_MATCH_REFRESH_INTERVAL_MSEC", defaults.match_interval)
    ),
  admin_user: System.get_env("BASIC_AUTH_USER", defaults.admin),
  admin_secret: System.get_env("BASIC_AUTH_SECRET", defaults.admin),
  config_file: System.get_env("CONFIG_FILE", defaults.config_file),
  allowed_origins:
    System.get_env("ALLOWED_ORIGINS", defaults.allowed_origins) |> String.split(",", trim: true)

log_level =
  cond do
    System.get_env("DEBUG") == "1" -> :debug
    config_env() == :test -> :warning
    true -> :info
  end

config :logger, level: log_level
