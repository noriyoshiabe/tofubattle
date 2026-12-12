defmodule Tofu.Matchmaker do
  @moduledoc """
  Matches clients that asked to play a stage with strangers.

  For each stage, it keeps a reception where one client waits, and the rooms
  for matching with their members. A client who asks for a match is sent to
  the room with the fewest clients that has a vacancy, or else paired with the
  waiting client in a new room, or else made to wait.

  Every matchmaking interval (5 seconds), it also sends waiting clients to
  rooms that have got a vacancy, and ends rooms left with one client.

  All matchmaking goes through this one process, which keeps it consistent
  without locks. It must run only once in the cluster: when the server runs on
  several nodes, this module is the only place to change to run it as a
  cluster-wide singleton.
  """

  use GenServer

  alias Tofu.{Room, Topic}

  @max_clients 4

  def start_link(_arg), do: GenServer.start_link(__MODULE__, nil, name: __MODULE__)

  @doc """
  Asks for a match for the calling process as `client_id`.

  Returns `{:match, room_id}`, `:waiting`, or `:ignore` when the client is
  already in the room it would be sent to.
  """
  def match(stage_id, client_id), do: GenServer.call(__MODULE__, {:match, stage_id, client_id})

  @doc """
  Called by a room for matching, with the calling process as the room, when
  its members change.
  """
  def update_room(room), do: GenServer.cast(__MODULE__, {:update_room, self(), room})

  @doc """
  Returns the waiting client ID by stage ID, and the rooms for matching.
  """
  def info, do: GenServer.call(__MODULE__, :info)

  @impl true
  def init(nil) do
    schedule_tick()
    {:ok, %{reception: %{}, rooms: %{}}}
  end

  @impl true
  def handle_call({:match, stage_id, client_id}, {pid, _tag}, state) do
    case available_room(state, stage_id) do
      %{id: room_id, client_ids: client_ids} ->
        reply = if client_id in client_ids, do: :ignore, else: {:match, room_id}
        {:reply, reply, state}

      nil ->
        case state.reception do
          # The client may have reconnected while waiting, so the newer
          # connection takes over the wait.
          %{^stage_id => %{client_id: ^client_id} = waiting} ->
            Process.demonitor(waiting.monitor, [:flush])
            {:reply, :waiting, wait(state, stage_id, client_id, pid)}

          %{^stage_id => waiting} ->
            room_id = new_room_id()
            {:reply, {:match, room_id}, send_to_room(state, stage_id, waiting, room_id)}

          _ ->
            {:reply, :waiting, wait(state, stage_id, client_id, pid)}
        end
    end
  end

  def handle_call(:info, _from, state) do
    reception =
      Map.new(state.reception, fn {stage_id, waiting} -> {stage_id, waiting.client_id} end)

    rooms = for {room_id, room} <- state.rooms, do: Map.put(room, :id, room_id)
    {:reply, %{reception: reception, rooms: rooms}, state}
  end

  @impl true
  def handle_cast({:update_room, pid, %{id: room_id, client_ids: []}}, state) do
    {:noreply, delete_room(state, room_id, pid)}
  end

  def handle_cast({:update_room, pid, room}, state) do
    monitor =
      case state.rooms[room.id] do
        %{pid: ^pid, monitor: monitor} -> monitor
        _ -> Process.monitor(pid)
      end

    entry =
      room
      |> Map.take([:stage_id, :client_ids, :available_at, :alone_at])
      |> Map.merge(%{pid: pid, monitor: monitor})

    {:noreply, put_in(state.rooms[room.id], entry)}
  end

  @impl true
  def handle_info({:DOWN, monitor, :process, pid, _reason}, state) do
    reception =
      state.reception
      |> Enum.reject(fn {_stage_id, waiting} -> waiting.monitor == monitor end)
      |> Map.new()

    rooms =
      state.rooms
      |> Enum.reject(fn {_room_id, room} -> room.pid == pid end)
      |> Map.new()

    {:noreply, %{state | reception: reception, rooms: rooms}}
  end

  def handle_info(:tick, state) do
    state =
      Enum.reduce(state.reception, state, fn {stage_id, waiting}, state ->
        case available_room(state, stage_id) do
          %{id: room_id} -> send_to_room(state, stage_id, waiting, room_id)
          nil -> state
        end
      end)

    state =
      state.rooms
      |> Enum.filter(fn {_room_id, room} -> alone?(room) end)
      |> Enum.reduce(state, fn {room_id, room}, state ->
        Room.finish(room_id)
        delete_room(state, room_id, room.pid)
      end)

    schedule_tick()
    {:noreply, state}
  end

  # The room with the fewest clients that is not waiting out the interval after
  # it got a vacancy.
  defp available_room(state, stage_id) do
    state.rooms
    |> Enum.filter(fn {_room_id, room} -> room.stage_id == stage_id end)
    |> Enum.map(fn {room_id, room} -> Map.put(room, :id, room_id) end)
    |> Enum.sort_by(&{length(&1.client_ids), &1.id})
    |> Enum.take_while(&(length(&1.client_ids) < @max_clients))
    |> Enum.find(&interval_passed?(&1.available_at))
  end

  defp alone?(room) do
    length(room.client_ids) == 1 and room.alone_at != nil and interval_passed?(room.alone_at)
  end

  defp interval_passed?(nil), do: true

  defp interval_passed?(time) do
    DateTime.diff(DateTime.utc_now(), time, :millisecond) > interval()
  end

  defp wait(state, stage_id, client_id, pid) do
    waiting = %{client_id: client_id, monitor: Process.monitor(pid)}
    put_in(state.reception[stage_id], waiting)
  end

  defp send_to_room(state, stage_id, waiting, room_id) do
    Process.demonitor(waiting.monitor, [:flush])
    Topic.broadcast(Topic.client(waiting.client_id), {:match_found, room_id})
    %{state | reception: Map.delete(state.reception, stage_id)}
  end

  defp delete_room(state, room_id, pid) do
    case state.rooms[room_id] do
      %{pid: ^pid, monitor: monitor} ->
        Process.demonitor(monitor, [:flush])
        %{state | rooms: Map.delete(state.rooms, room_id)}

      _ ->
        state
    end
  end

  defp new_room_id do
    for _ <- 1..12, into: "", do: <<Enum.random(~c"0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ")>>
  end

  defp schedule_tick, do: Process.send_after(self(), :tick, interval())

  defp interval, do: Application.fetch_env!(:tofu, :match_interval)
end
