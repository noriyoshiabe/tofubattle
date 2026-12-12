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
        admin_credential: "test",
        config_file: "tmp/test/config.json",
        allowed_origins: ""
      }

    :dev ->
      %{
        port: "8080",
        match_interval: "5000",
        admin_credential: "admin",
        config_file: "tmp/config.json",
        # The Vite dev server's default origin.
        allowed_origins: "http://localhost:5173"
      }

    # The admin pages have no default credentials in production, so that a
    # missing setting stops the server from starting rather than opening them.
    :prod ->
      %{
        port: "8080",
        match_interval: "5000",
        admin_credential: nil,
        config_file: "config.json",
        allowed_origins: ""
      }
  end

admin_credential = fn name ->
  System.get_env(name) || defaults.admin_credential ||
    raise "#{name} must be set for the admin pages."
end

config :tofu,
  port: String.to_integer(System.get_env("PORT", defaults.port)),
  match_interval:
    String.to_integer(
      System.get_env("DEBUG_MATCH_REFRESH_INTERVAL_MSEC", defaults.match_interval)
    ),
  admin_user: admin_credential.("BASIC_AUTH_USER"),
  admin_secret: admin_credential.("BASIC_AUTH_SECRET"),
  config_file: System.get_env("CONFIG_FILE", defaults.config_file),
  admin_test_enabled: System.get_env("ADMIN_TEST_ENABLED") == "1",
  allowed_origins:
    System.get_env("ALLOWED_ORIGINS", defaults.allowed_origins) |> String.split(",", trim: true)

log_level =
  cond do
    System.get_env("DEBUG") == "1" -> :debug
    config_env() == :test -> :warning
    true -> :info
  end

config :logger, level: log_level
