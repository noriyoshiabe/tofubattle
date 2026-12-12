defmodule Tofu.MixProject do
  use Mix.Project

  # The frontend and the server share one product version, kept in the
  # frontend's package.json.
  @version "../package.json" |> File.read!() |> JSON.decode!() |> Map.fetch!("version")

  def project do
    [
      app: :tofu,
      version: @version,
      elixir: "~> 1.20",
      start_permanent: Mix.env() == :prod,
      elixirc_paths: elixirc_paths(Mix.env()),
      deps: deps(),
      releases: releases()
    ]
  end

  def application do
    [
      extra_applications: [:logger, :eex],
      mod: {Tofu.Application, []}
    ]
  end

  # The test client in test/support is also compiled in dev, so that it can be
  # driven by hand from iex against a running server.
  defp elixirc_paths(:prod), do: ["lib"]
  defp elixirc_paths(_), do: ["lib", "test/support"]

  defp deps do
    [
      {:bandit, "~> 1.0"},
      {:plug, "~> 1.0"},
      {:websock_adapter, "~> 0.7"},
      {:phoenix_pubsub, "~> 2.1"},
      {:gun, "~> 2.0", only: [:dev, :test]},
      {:req, "~> 0.7", only: [:dev, :test]}
    ]
  end

  defp releases do
    [
      tofu: [
        include_executables_for: [:unix],
        steps: [:assemble, :tar]
      ]
    ]
  end
end
