defmodule Tofu.SessionLog do
  @moduledoc """
  Records when clients connect, disconnect, enter and leave rooms, to the
  Pub/Sub topic given by `SESSION_LOG_TOPIC_ID` when `SESSION_LOG_ENABLED=1`.
  The fields are the columns of the session_log table in BigQuery.
  """

  alias Tofu.Client
  alias Tofu.GCP.PubSub

  @events %{connect: "CONNECT", disconnect: "DISCONNECT", enter: "ENTER", leave: "LEAVE"}

  @doc """
  Records `event` for `client`. `room` has the room's `id`, `stage_id` and
  `matching`, and is given for `:enter` and `:leave`.
  """
  def record(event, %Client{} = client, room \\ nil) do
    if topic_id = Application.fetch_env!(:tofu, :session_log_topic_id) do
      PubSub.publish(topic_id, %{
        timestamp: System.os_time(:microsecond),
        event: Map.fetch!(@events, event),
        device_id: client.device_id,
        nickname: client.user_info["nickname"],
        room_id: room && room.id,
        stage_id: room && room.stage_id,
        is_match: room && room.matching,
        ip_address: client.ip_address,
        user_agent: client.user_agent
      })
    end

    :ok
  end
end
