import Config

# Tests use another port so that they can run while a dev server is up.
default_port = if config_env() == :test, do: "4002", else: "8080"

config :tofu, port: String.to_integer(System.get_env("PORT", default_port))
