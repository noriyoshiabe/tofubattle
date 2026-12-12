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
      deps: deps(),
      releases: releases()
    ]
  end

  def application do
    [
      extra_applications: [:logger],
      mod: {Tofu.Application, []}
    ]
  end

  defp deps do
    [
      {:bandit, "~> 1.0"},
      {:plug, "~> 1.0"}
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
