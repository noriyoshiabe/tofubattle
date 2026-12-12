defmodule Tofu.Room do
  @moduledoc """
  A room where up to four clients play together. Each room is a process that
  owns its members, so entering and leaving are handled one at a time without
  locks.

  A room starts when the first client enters and stops when the last one
  leaves. Members are monitored, so a client that disconnects or crashes
  leaves the room by itself.

  A room for matching reports its members to `Tofu.Matchmaker` whenever they
  change.
  """

  use GenServer, restart: :temporary

  alias Tofu.{Matchmaker, Naming, Topic}

  @max_clients 4

  defstruct [
    :id,
    :stage_id,
    :matching,
    :created_at,
    members: %{},
    available_at: nil,
    alone_at: nil
  ]

  def start_link({room_id, _stage_id, _matching} = arg) do
    GenServer.start_link(__MODULE__, arg, name: Naming.via({:room, room_id}))
  end

  @doc """
  Puts the calling process into the room as `client_id`, starting the room if
  it does not exist yet.

  Returns `{:ok, room}` with the stage ID and the other members, or
  `{:error, :forbidden}` when `matching` does not match the room's, or
  `{:error, :no_vacancy}` when the room is full.
  """
  def enter(room_id, stage_id, matching, client_id, user_info) do
    request = {:enter, matching, client_id, user_info}

    # A room stops as soon as its last member leaves, so the room found here
    # may stop before it gets the request. Then a new one is started.
    Enum.reduce_while(1..3, nil, fn _attempt, _result ->
      pid = Naming.whereis({:room, room_id}) || start(room_id, stage_id, matching)

      try do
        {:halt, GenServer.call(pid, request)}
      catch
        :exit, reason -> {:cont, {:error, reason}}
      end
    end)
  end

  @doc """
  Takes the calling process out of the room. A newer connection of the same
  client stays.
  """
  def leave(room_id, client_id), do: call(room_id, {:leave, client_id}, :ok)

  @doc """
  Ends a matching room left with one client: the client is told with
  `match_finish` and the room stops. Nothing happens if someone has joined in
  the meantime.
  """
  def finish(room_id) do
    if pid = Naming.whereis({:room, room_id}), do: GenServer.cast(pid, :finish)
    :ok
  end

  @doc """
  Returns the room, or nil if it does not exist.
  """
  def info(room_id), do: call(room_id, :info, nil)

  def exists?(room_id), do: Naming.whereis({:room, room_id}) != nil

  def ids, do: Naming.ids(:room)

  defp start(room_id, stage_id, matching) do
    spec = {__MODULE__, {room_id, stage_id, matching}}

    case DynamicSupervisor.start_child(Tofu.RoomSupervisor, spec) do
      {:ok, pid} -> pid
      {:error, {:already_started, pid}} -> pid
    end
  end

  defp call(room_id, request, default) do
    case Naming.whereis({:room, room_id}) do
      nil ->
        default

      pid ->
        try do
          GenServer.call(pid, request)
        catch
          :exit, _reason -> default
        end
    end
  end

  @impl true
  def init({room_id, stage_id, matching}) do
    {:ok,
     %__MODULE__{
       id: room_id,
       stage_id: stage_id,
       matching: matching,
       created_at: DateTime.utc_now()
     }}
  end

  @impl true
  def handle_call(
        {:enter, matching, _client_id, _user_info},
        _from,
        %{matching: room_matching} = room
      )
      when matching != room_matching do
    {:reply, {:error, :forbidden}, room}
  end

  def handle_call({:enter, _matching, client_id, user_info}, {pid, _tag}, room) do
    if not Map.has_key?(room.members, client_id) and map_size(room.members) >= @max_clients do
      {:reply, {:error, :no_vacancy}, room}
    else
      demonitor(room.members[client_id])
      member = %{pid: pid, monitor: Process.monitor(pid), user_info: user_info}
      room = update_members(room, Map.put(room.members, client_id, member))

      others =
        for {id, member} <- room.members, id != client_id do
          %{id: id, user_info: member.user_info}
        end

      {:reply, {:ok, %{stage_id: room.stage_id, clients: others}}, room}
    end
  end

  def handle_call({:leave, client_id}, {pid, _tag}, room) do
    case room.members do
      %{^client_id => %{pid: ^pid}} -> remove_member(room, client_id, :ok)
      _ -> {:reply, :ok, room}
    end
  end

  def handle_call(:info, _from, room) do
    info =
      room
      |> Map.take([:id, :stage_id, :matching, :created_at, :available_at, :alone_at])
      |> Map.put(:clients, for({id, m} <- room.members, do: %{id: id, user_info: m.user_info}))

    {:reply, info, room}
  end

  @impl true
  def handle_cast(:finish, room) do
    if map_size(room.members) == 1 do
      for {client_id, _member} <- room.members do
        Topic.broadcast(Topic.client(client_id), {:match_finish, room.id})
      end

      {:stop, :normal, room}
    else
      {:noreply, room}
    end
  end

  @impl true
  def handle_info({:DOWN, monitor, :process, _pid, _reason}, room) do
    case Enum.find(room.members, fn {_id, member} -> member.monitor == monitor end) do
      {client_id, _member} -> remove_member(room, client_id, :noreply)
      nil -> {:noreply, room}
    end
  end

  defp remove_member(room, client_id, reply) do
    demonitor(room.members[client_id])
    room = update_members(room, Map.delete(room.members, client_id))

    case {map_size(room.members), reply} do
      {0, :ok} -> {:stop, :normal, :ok, room}
      {0, :noreply} -> {:stop, :normal, room}
      {_count, :ok} -> {:reply, :ok, room}
      {_count, :noreply} -> {:noreply, room}
    end
  end

  # The times are for matchmaking: a room that has gone from full to one vacancy
  # is offered again, and a room left with one client is ended, only after the
  # matchmaking interval has passed since then.
  defp update_members(room, members) do
    before = map_size(room.members)
    now = DateTime.utc_now()

    room = %{
      room
      | members: members,
        available_at:
          if(before == @max_clients and map_size(members) == @max_clients - 1,
            do: now,
            else: room.available_at
          ),
        alone_at: if(map_size(members) == 1 and before != 1, do: now, else: room.alone_at)
    }

    if room.matching do
      Matchmaker.update_room(%{
        id: room.id,
        stage_id: room.stage_id,
        client_ids: Map.keys(room.members),
        available_at: room.available_at,
        alone_at: room.alone_at
      })
    end

    room
  end

  defp demonitor(nil), do: :ok
  defp demonitor(%{monitor: monitor}), do: Process.demonitor(monitor, [:flush])
end
