defmodule Tofu.Config.Store do
  @moduledoc """
  Where the game settings edited on the admin page are kept across restarts.

  A file is enough on a single node. With several nodes, an implementation
  shared by the nodes (Mnesia and so on) can take its place.
  """

  @callback load() :: {:ok, map()} | :not_found | {:error, term()}
  @callback save(map()) :: :ok | {:error, term()}
end
