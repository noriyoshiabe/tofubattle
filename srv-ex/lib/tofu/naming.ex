defmodule Tofu.Naming do
  @moduledoc """
  Resolves names, such as `{:room, room_id}`, to processes.

  Every lookup goes through this module, so that the node-local `Registry` can
  be replaced with a cluster-wide registry (`:global`, Horde, Syn and so on)
  when the server runs on several nodes.
  """

  def child_spec(_arg) do
    Registry.child_spec(keys: :unique, name: __MODULE__)
  end

  @doc """
  Returns a name to start or call a process with, as in `GenServer.start_link/3`.
  """
  def via(name), do: {:via, Registry, {__MODULE__, name}}

  def whereis(name) do
    case Registry.lookup(__MODULE__, name) do
      [{pid, _value}] -> pid
      [] -> nil
    end
  end

  @doc """
  Returns the IDs registered under `kind`, such as the room IDs for `:room`.
  """
  def ids(kind) do
    Registry.select(__MODULE__, [{{{kind, :"$1"}, :_, :_}, [], [:"$1"]}])
  end
end
