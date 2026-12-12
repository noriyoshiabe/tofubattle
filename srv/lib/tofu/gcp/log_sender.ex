defmodule Tofu.GCP.LogSender do
  @moduledoc """
  Sends the entries from `Tofu.GCP.LogHandler` to Cloud Logging.

  The entries are kept in memory and sent together, every second or once 100
  have been kept, in one `entries:write` request instead of one request per
  log. What is kept is sent when the server stops. If the server crashes, up to
  a second of logs may not reach Cloud Logging; they are still in journald.

  The entries are written to the log "tofu-web" of the GCE instance with the
  label role=web, as the Go server did. The alert on error logs counts entries
  of the resource type gce_instance.
  """

  use GenServer

  require Logger

  alias Tofu.GCP.Metadata

  @url "https://logging.googleapis.com/v2/entries:write"
  @interval 1000
  @batch_size 100
  # When Cloud Logging cannot be reached, the oldest entries are dropped
  # beyond this number to cap the memory.
  @max_entries 10_000

  def start_link(_arg), do: GenServer.start_link(__MODULE__, nil, name: __MODULE__)

  def add(entry), do: GenServer.cast(__MODULE__, {:add, entry})

  @impl true
  def init(nil) do
    # Trapping exits makes the supervisor call terminate/2 on shutdown, where
    # the entries kept are sent.
    Process.flag(:trap_exit, true)
    schedule_send()
    {:ok, %{entries: [], count: 0}}
  end

  @impl true
  def handle_cast({:add, entry}, %{entries: entries, count: count} = state) do
    state =
      if count >= @max_entries,
        do: %{state | entries: [entry | Enum.drop(entries, -1)]},
        else: %{state | entries: [entry | entries], count: count + 1}

    if state.count >= @batch_size, do: {:noreply, send_entries(state)}, else: {:noreply, state}
  end

  @impl true
  def handle_info(:send, state) do
    schedule_send()
    {:noreply, send_entries(state)}
  end

  @impl true
  def terminate(_reason, state) do
    send_entries(state)
    :ok
  end

  defp schedule_send, do: Process.send_after(self(), :send, @interval)

  defp send_entries(%{entries: []} = state), do: state

  # The warnings here go only to the console, since LogHandler does not send
  # what this process logs.
  defp send_entries(state) do
    case write(Enum.reverse(state.entries)) do
      :ok ->
        %{state | entries: [], count: 0}

      # Entries refused as invalid would be refused again, so they are dropped.
      {:error, {status, _body} = error} when status in 400..499 ->
        Logger.warning("Cloud Logging refused logs.", error: inspect(error))
        %{state | entries: [], count: 0}

      # The others are sent again with the next batch.
      {:error, error} ->
        Logger.warning("Failed to send logs to Cloud Logging.", error: inspect(error))
        state
    end
  end

  defp write(entries) do
    with {:ok, project_id} <- Metadata.project_id(),
         {:ok, instance_id} <- Metadata.instance_id(),
         {:ok, zone} <- Metadata.zone(),
         {:ok, token} <- Metadata.access_token() do
      body = %{
        logName: "projects/#{project_id}/logs/tofu-web",
        resource: %{
          type: "gce_instance",
          labels: %{project_id: project_id, instance_id: instance_id, zone: zone}
        },
        labels: %{role: "web"},
        entries: entries
      }

      case Req.post(@url,
             body: JSON.encode!(body),
             headers: [
               {"content-type", "application/json"},
               {"authorization", "Bearer " <> token}
             ],
             retry: false,
             receive_timeout: 5000
           ) do
        {:ok, %{status: 200}} -> :ok
        {:ok, response} -> {:error, {response.status, response.body}}
        {:error, reason} -> {:error, reason}
      end
    end
  end
end
