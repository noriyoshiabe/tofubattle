defmodule Tofu.Application do
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    children = [
      {Bandit, plug: Tofu.Router, port: Application.fetch_env!(:tofu, :port)}
    ]

    opts = [strategy: :one_for_one, name: Tofu.Supervisor]
    Supervisor.start_link(children, opts)
  end
end
