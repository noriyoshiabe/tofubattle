defmodule Tofu.Clients do
  @moduledoc """
  Lists the connected clients, for the admin API.

  Each connection registers its `Tofu.Client` under the client ID and updates
  it when it changes. The keys may be duplicated: when a client reconnects, the
  old connection can still be registered for a moment until it closes.

  This list is node-local. With several nodes, the admin API would have to
  gather it from every node.
  """

  alias Tofu.Client

  def child_spec(_arg) do
    Registry.child_spec(keys: :duplicate, name: __MODULE__)
  end

  @doc """
  Registers or updates the client of the calling process.
  """
  def put(%Client{id: id} = client) do
    Registry.unregister(__MODULE__, id)
    {:ok, _owner} = Registry.register(__MODULE__, id, client)
    :ok
  end

  @doc """
  Returns all clients, oldest connection first.
  """
  def list do
    __MODULE__
    |> Registry.select([{{:_, :_, :"$1"}, [], [:"$1"]}])
    |> Enum.sort_by(& &1.connected_at, DateTime)
  end

  def count, do: Registry.count(__MODULE__)

  def get(client_ids) do
    for id <- client_ids, {_pid, client} <- Registry.lookup(__MODULE__, id), do: client
  end
end
