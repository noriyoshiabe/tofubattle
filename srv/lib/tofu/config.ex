defmodule Tofu.Config do
  @moduledoc """
  The game settings sent to clients, such as the player and shot speeds. They
  are edited on the admin page and sent to every client when changed.
  """

  use GenServer

  require Logger

  alias Tofu.{Message, Topic}

  @store Tofu.Config.FileStore

  def start_link(_arg), do: GenServer.start_link(__MODULE__, nil, name: __MODULE__)

  def get, do: GenServer.call(__MODULE__, :get)

  @doc """
  Saves the settings and sends them to every client.
  """
  def put(config), do: GenServer.call(__MODULE__, {:put, config})

  def reset, do: put(defaults())

  def defaults do
    %{
      "player" => %{"speed" => %{"default" => 50, "down" => 20, "up" => 70}},
      "shot" => %{"speed" => %{"default" => 50, "down" => 10, "up" => 70}},
      "autoFire" => %{"interval" => 125},
      "autoRecovery" => %{"interval" => 200},
      "movingCycle" => %{"knife" => 8000}
    }
  end

  @impl true
  def init(nil) do
    config =
      case @store.load() do
        {:ok, stored} ->
          deep_merge(defaults(), stored)

        :not_found ->
          defaults()

        {:error, reason} ->
          Logger.error("Failed to load the config. Using the defaults.", reason: inspect(reason))
          defaults()
      end

    {:ok, config}
  end

  @impl true
  def handle_call(:get, _from, config), do: {:reply, config, config}

  def handle_call({:put, new_config}, _from, config) do
    case @store.save(new_config) do
      :ok ->
        Topic.broadcast(Topic.all_clients(), {:push, Message.config(new_config)})
        {:reply, :ok, new_config}

      {:error, reason} ->
        {:reply, {:error, reason}, config}
    end
  end

  # Settings added after the file was saved take their default values.
  defp deep_merge(defaults, stored) do
    Map.merge(defaults, stored, fn
      _key, default, value when is_map(default) and is_map(value) -> deep_merge(default, value)
      _key, _default, value -> value
    end)
  end
end
