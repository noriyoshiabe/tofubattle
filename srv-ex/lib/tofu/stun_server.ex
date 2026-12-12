defmodule Tofu.STUNServer do
  @moduledoc """
  Answers STUN requests on UDP, on the port given by `STUN_PORT` (3478).
  """

  use GenServer

  require Logger

  def start_link(_arg), do: GenServer.start_link(__MODULE__, nil, name: __MODULE__)

  @impl true
  def init(nil) do
    port = Application.fetch_env!(:tofu, :stun_port)

    # Packets are taken one at a time, so that a flood of them waits in the
    # socket rather than filling this process's mailbox.
    {:ok, socket} = :gen_udp.open(port, [:binary, active: :once])
    Logger.info("STUN listening on UDP #{port}.")
    {:ok, socket}
  end

  @impl true
  def handle_info({:udp, socket, address, port, packet}, socket) do
    case Tofu.STUN.handle(packet, address, port) do
      {:ok, response} -> :gen_udp.send(socket, address, port, response)
      :ignore -> :ok
    end

    :inet.setopts(socket, active: :once)
    {:noreply, socket}
  end
end
