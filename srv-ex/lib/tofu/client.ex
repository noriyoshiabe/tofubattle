defmodule Tofu.Client do
  @moduledoc """
  What the server knows about a connected client. Each connection process
  holds its own client.
  """

  defstruct [
    :id,
    :ip_address,
    :user_agent,
    :connected_at,
    device_id: "",
    room_id: nil,
    user_info: %{"nickname" => ""},
    match_waiting: false,
    match_stage_id: nil
  ]
end
