defmodule Tofu.Admin.Operation do
  @moduledoc """
  Operations on the admin pages that act on every node.
  """

  alias Tofu.Topic

  @doc """
  Disconnects every client and ends every room. The rooms would end anyway
  once their members are gone; ending them here also clears rooms that nobody
  is in.
  """
  def reset do
    Topic.broadcast(Topic.all_clients(), :disconnect)
    :erpc.multicall([node() | Node.list()], __MODULE__, :stop_local_rooms, [], 10_000)
    :ok
  end

  @doc """
  Stops the server on every node. systemd starts it again.
  """
  def restart do
    :erpc.multicast([node() | Node.list()], System, :stop, [])
  end

  @doc false
  def stop_local_rooms do
    for {_id, pid, _type, _modules} <- DynamicSupervisor.which_children(Tofu.RoomSupervisor) do
      DynamicSupervisor.terminate_child(Tofu.RoomSupervisor, pid)
    end

    :ok
  end
end
