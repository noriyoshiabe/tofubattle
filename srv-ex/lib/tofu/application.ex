defmodule Tofu.Application do
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    children = [
      {Phoenix.PubSub, name: Tofu.PubSub},
      Tofu.Naming,
      Tofu.Clients,
      Tofu.Config,
      {DynamicSupervisor, name: Tofu.RoomSupervisor, strategy: :one_for_one},
      Tofu.Matchmaker,
      Tofu.Admin.Load,
      {Bandit, plug: Tofu.Router, port: Application.fetch_env!(:tofu, :port)}
    ]

    opts = [strategy: :one_for_one, name: Tofu.Supervisor]
    Supervisor.start_link(children, opts)
  end
end
