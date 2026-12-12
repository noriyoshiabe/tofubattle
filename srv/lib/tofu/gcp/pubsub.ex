defmodule Tofu.GCP.PubSub do
  @moduledoc """
  Publishes messages to Cloud Pub/Sub, from where they are written to
  BigQuery.

  Publishing runs in a separate task, so that a slow or failing Pub/Sub never
  holds up the caller. With `PUBSUB_EMULATOR_HOST`, messages go to the local
  emulator without credentials.
  """

  require Logger

  alias Tofu.GCP.Metadata

  @doc """
  Publishes `message` as JSON to the topic.
  """
  def publish(topic_id, message) do
    Task.Supervisor.start_child(Tofu.TaskSupervisor, fn -> do_publish(topic_id, message) end)
    :ok
  end

  defp do_publish(topic_id, message) do
    body = %{messages: [%{data: Base.encode64(JSON.encode!(message))}]}

    with {:ok, project_id} <- project_id(),
         {:ok, base_url, headers} <- endpoint(),
         url = "#{base_url}/v1/projects/#{project_id}/topics/#{topic_id}:publish",
         {:ok, %{status: 200}} <-
           Req.post(url,
             body: JSON.encode!(body),
             headers: [{"content-type", "application/json"} | headers],
             retry: false,
             receive_timeout: 5000
           ) do
      :ok
    else
      error ->
        Logger.warning("Failed to publish to Pub/Sub.", topic: topic_id, error: inspect(error))
    end
  end

  defp project_id do
    case Application.fetch_env!(:tofu, :pubsub_project_id) do
      nil -> Metadata.project_id()
      project_id -> {:ok, project_id}
    end
  end

  defp endpoint do
    case Application.fetch_env!(:tofu, :pubsub_emulator_host) do
      nil ->
        with {:ok, token} <- Metadata.access_token() do
          {:ok, "https://pubsub.googleapis.com", [{"authorization", "Bearer " <> token}]}
        end

      host ->
        {:ok, "http://" <> host, []}
    end
  end
end
