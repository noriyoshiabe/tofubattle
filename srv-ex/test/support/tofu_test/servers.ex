defmodule TofuTest.Servers do
  @moduledoc """
  The servers the integration tests connect to.

  `TOFU_TEST_SERVERS` lists them as "host:port" separated by commas. The tests
  use up to two servers to check that clients on different servers can play
  together. With a single server, both point to it. Without the variable, the
  tests run against the server started by `mix test` itself.

  Set `TOFU_TEST_GO=1` when the servers are the Go server, to skip the tests
  of what the Go server gets wrong.

  The admin API is called with `TOFU_TEST_ADMIN_USER` and
  `TOFU_TEST_ADMIN_SECRET`, which have to match the server's Basic auth.
  """

  def address(n) when n in [1, 2] do
    servers = servers()
    Enum.at(servers, n - 1, List.last(servers))
  end

  def url(n), do: "http://" <> address(n)

  def go?, do: System.get_env("TOFU_TEST_GO") == "1"

  def admin_credentials do
    user = System.get_env("TOFU_TEST_ADMIN_USER", "test")
    secret = System.get_env("TOFU_TEST_ADMIN_SECRET", "test")
    "#{user}:#{secret}"
  end

  defp servers do
    case System.get_env("TOFU_TEST_SERVERS") do
      nil -> ["localhost:#{Application.fetch_env!(:tofu, :port)}"]
      servers -> String.split(servers, ",", trim: true)
    end
  end
end
