defmodule Tofu.Application do
  @moduledoc false

  use Application

  @impl true
  def start(_type, _args) do
    children = [
      {Task.Supervisor, name: Tofu.TaskSupervisor},
      Tofu.GCP.Metadata,
      gcp_log_sender(),
      {Phoenix.PubSub, name: Tofu.PubSub},
      Tofu.Naming,
      Tofu.Clients,
      Tofu.Config,
      {DynamicSupervisor, name: Tofu.RoomSupervisor, strategy: :one_for_one},
      Tofu.Matchmaker,
      Tofu.Admin.Load,
      Tofu.STUNServer,
      {Bandit, plug: Tofu.Router, port: Application.fetch_env!(:tofu, :port)}
    ]

    opts = [strategy: :one_for_one, name: Tofu.Supervisor]

    with {:ok, pid} <- Supervisor.start_link(Enum.reject(children, &is_nil/1), opts) do
      if Application.fetch_env!(:tofu, :gcp_logging) do
        :ok = :logger.add_handler(:gcp, Tofu.GCP.LogHandler, %{})
      end

      {:ok, pid}
    end
  end

  # Started early, so that it is stopped late and sends the logs of the other
  # processes stopping.
  defp gcp_log_sender do
    if Application.fetch_env!(:tofu, :gcp_logging), do: Tofu.GCP.LogSender
  end
end
