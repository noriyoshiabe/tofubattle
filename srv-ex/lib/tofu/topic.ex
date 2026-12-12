defmodule Tofu.Topic do
  @moduledoc """
  PubSub topics. Notifications to clients and rooms go through these topics
  rather than to pids, so that they reach the processes on any node.
  """

  def broadcast(topic, message) do
    Phoenix.PubSub.broadcast(Tofu.PubSub, topic, message)
  end

  def broadcast_from(topic, message) do
    Phoenix.PubSub.broadcast_from(Tofu.PubSub, self(), topic, message)
  end

  def subscribe(topic), do: Phoenix.PubSub.subscribe(Tofu.PubSub, topic)

  def unsubscribe(topic), do: Phoenix.PubSub.unsubscribe(Tofu.PubSub, topic)

  @doc "Messages to one client, subscribed by its connections."
  def client(client_id), do: "client:" <> client_id

  @doc "Messages to every client in a room, subscribed by its members."
  def room(room_id), do: "room:" <> room_id

  @doc "Messages to every client."
  def all_clients, do: "clients"
end
