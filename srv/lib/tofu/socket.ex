defmodule Tofu.Socket do
  @moduledoc """
  A WebSocket connection from a client. Each connection runs in its own
  process, which holds the `Tofu.Client`.

  The first message must be `identify`. After that, each message is handled by
  the handlers for its type in order, until one of them stops the chain:

  | type        | handlers       |
  | ----------- | -------------- |
  | `enter`     | enter, relay   |
  | `leave`     | relay, leave   |
  | `time`      | time           |
  | `config`    | config         |
  | `user_info` | user_info      |
  | `match`     | match          |
  | `ping`      | ping           |
  | others      | relay          |

  Relayed messages, such as the WebRTC signaling between peers, are passed on
  as they arrived, without being decoded and encoded again.
  """

  @behaviour WebSock

  require Logger

  alias Tofu.{Client, Clients, Matchmaker, Message, Room, SessionLog, Topic}

  @max_room_id_length 26

  @impl true
  def init(%{ip_address: ip_address, user_agent: user_agent}) do
    client = %Client{
      ip_address: ip_address,
      user_agent: user_agent,
      connected_at: DateTime.utc_now()
    }

    {:ok, client}
  end

  @impl true
  def handle_in({raw, _opts}, %Client{id: nil} = client) do
    case Message.parse(raw) do
      {:ok, %{"type" => "identify"} = message} ->
        {:ok, identify(message, client)}

      _ ->
        Logger.warning("The first message is not identify.", raw_message: raw)
        {:stop, :normal, client}
    end
  end

  def handle_in({raw, _opts}, client) do
    case Message.parse(raw) do
      {:ok, message} ->
        {replies, client} = run_handlers(handlers(message["type"]), message, raw, client)
        reply(replies, client)

      :error ->
        Logger.warning("Invalid message.", raw_message: raw, client_id: client.id)
        {:ok, client}
    end
  end

  @impl true
  def handle_info({:dispose, pid}, client) when pid != self() do
    Logger.debug("Closed for a newer connection of the same client.", client_id: client.id)
    {:stop, :normal, client}
  end

  def handle_info(:disconnect, client), do: {:stop, :normal, client}

  def handle_info({:push, data}, client), do: reply([data], client)

  def handle_info({:relay, raw}, client), do: reply([raw], client)

  def handle_info({:match_found, room_id}, client) do
    reply([Message.match(room_id)], put(%{client | match_waiting: false}))
  end

  def handle_info({:match_finish, _room_id}, client) do
    reply([Message.match_finish()], put(leave_room(client)))
  end

  def handle_info(_message, client), do: {:ok, client}

  # The room notices the disconnection by its monitor. Only the session log
  # is left to record here.
  @impl true
  def terminate(_reason, %Client{id: nil}), do: :ok

  def terminate(_reason, client) do
    if room = client.room_id && Room.info(client.room_id) do
      SessionLog.record(:leave, client, room)
    end

    SessionLog.record(:disconnect, client)
    :ok
  end

  defp reply([], client), do: {:ok, client}
  defp reply(replies, client), do: {:push, Enum.map(replies, &{:text, &1}), client}

  defp put(client) do
    Clients.put(client)
    client
  end

  defp identify(message, client) do
    client = %{
      client
      | id: message["from"],
        device_id: string(message["device_id"]),
        user_info: user_info(message["user_info"])
    }

    # Older connections of the same client, on this node or another, close
    # themselves on this message. It is sent before subscribing so that this
    # connection does not get it.
    Topic.broadcast(Topic.client(client.id), {:dispose, self()})
    Topic.subscribe(Topic.client(client.id))
    Topic.subscribe(Topic.all_clients())

    Logger.debug("Identified.", client_id: client.id)
    SessionLog.record(:connect, client)
    put(client)
  end

  defp handlers("enter"), do: [&enter/3, &relay/3]
  defp handlers("leave"), do: [&relay/3, &leave/3]
  defp handlers("time"), do: [&time/3]
  defp handlers("config"), do: [&config/3]
  defp handlers("user_info"), do: [&user_info/3]
  defp handlers("match"), do: [&match/3]
  defp handlers("ping"), do: [&ping/3]
  defp handlers(_type), do: [&relay/3]

  # Each handler returns {:cont | :halt, replies, client}.
  defp run_handlers(handlers, message, raw, client) do
    Enum.reduce_while(handlers, {[], client}, fn handler, {replies, client} ->
      {next, new_replies, client} = handler.(message, raw, client)
      {next, {replies ++ new_replies, client}}
    end)
  end

  defp enter(message, _raw, client) do
    room_id = message["room_id"]
    stage_id = string(message["stage_id"])
    matching = message["matching"] == true

    cond do
      not is_binary(room_id) or room_id == "" ->
        Logger.warning("No room ID in enter.", client_id: client.id)
        {:halt, [], client}

      byte_size(room_id) > @max_room_id_length ->
        Logger.warning("The room ID is too long.", client_id: client.id, room_id: room_id)
        {:halt, [Message.forbidden()], client}

      true ->
        client = if client.room_id != room_id, do: leave_room(client), else: client

        case Room.enter(room_id, stage_id, matching, client.id, client.user_info) do
          {:ok, room} ->
            if client.room_id != room_id, do: Topic.subscribe(Topic.room(room_id))
            client = put(%{client | room_id: room_id})
            Logger.debug("Entered.", client_id: client.id, room_id: room_id)

            SessionLog.record(:enter, client, %{
              id: room_id,
              stage_id: room.stage_id,
              matching: matching
            })

            {:cont, [Message.room(room_id, room.stage_id, room.clients)], client}

          {:error, :forbidden} ->
            Logger.warning("The matching flag differs from the room's.", client_id: client.id)
            {:halt, [Message.forbidden()], put(client)}

          {:error, :no_vacancy} ->
            {:halt, [Message.no_vacancy()], put(client)}

          {:error, reason} ->
            Logger.error("Failed to enter.", client_id: client.id, reason: inspect(reason))
            {:halt, [], put(client)}
        end
    end
  end

  defp leave(_message, _raw, %Client{room_id: nil} = client), do: {:halt, [], client}

  defp leave(_message, _raw, client) do
    Logger.debug("Left.", client_id: client.id, room_id: client.room_id)

    if room = Room.info(client.room_id) do
      SessionLog.record(:leave, client, room)
    end

    {:cont, [], put(leave_room(client))}
  end

  defp leave_room(%Client{room_id: nil} = client), do: client

  defp leave_room(client) do
    Room.leave(client.room_id, client.id)
    Topic.unsubscribe(Topic.room(client.room_id))
    %{client | room_id: nil}
  end

  # A message with `to` goes to that client, and one without goes to the
  # others in the room.
  defp relay(message, raw, client) do
    cond do
      client.room_id == nil ->
        Logger.warning("Relay before entering a room.", client_id: client.id)
        {:halt, [], client}

      message["room_id"] != client.room_id ->
        Logger.warning("Relay to another room.", client_id: client.id)
        {:halt, [], client}

      not Room.exists?(client.room_id) ->
        Logger.warning("Relay to a room that does not exist.", client_id: client.id)
        {:halt, [], client}

      true ->
        case message["to"] do
          to when is_binary(to) and to != "" -> Topic.broadcast(Topic.client(to), {:relay, raw})
          _ -> Topic.broadcast_from(Topic.room(client.room_id), {:relay, raw})
        end

        {:cont, [], client}
    end
  end

  defp match(message, _raw, client) do
    case message["stage_id"] do
      stage_id when is_binary(stage_id) and stage_id != "" ->
        client = %{client | match_stage_id: stage_id}

        case Matchmaker.match(stage_id, client.id) do
          {:match, room_id} ->
            {:cont, [Message.match(room_id)], put(%{client | match_waiting: false})}

          :waiting ->
            {:cont, [Message.match_waiting()], put(%{client | match_waiting: true})}

          :ignore ->
            {:cont, [], put(client)}
        end

      _ ->
        Logger.warning("No stage ID in match.", client_id: client.id)
        {:halt, [], client}
    end
  end

  # The client sends its time with a fraction of a millisecond, and gets it
  # back as it is to work out the offset to the server's clock.
  defp time(message, _raw, client) do
    client_time =
      case message["client_time"] do
        time when is_number(time) -> time
        _ -> 0
      end

    {:cont, [Message.time(client_time)], client}
  end

  defp config(_message, _raw, client) do
    {:cont, [Message.config(Tofu.Config.get())], client}
  end

  defp user_info(message, _raw, client) do
    {:cont, [], put(%{client | user_info: user_info(message["user_info"])})}
  end

  defp ping(_message, _raw, client), do: {:cont, [Message.pong()], client}

  defp user_info(%{"nickname" => nickname}) when is_binary(nickname),
    do: %{"nickname" => nickname}

  defp user_info(_user_info), do: %{"nickname" => ""}

  defp string(value) when is_binary(value), do: value
  defp string(_value), do: ""
end
