defmodule Tofu.TURN.UDPServer do
  @moduledoc """
  Answers STUN and TURN over UDP, on the port given by `STUN_PORT` (3478).
  """

  use GenServer

  require Logger

  alias Tofu.TURN.Client

  def start_link(_arg), do: GenServer.start_link(__MODULE__, nil, name: __MODULE__)

  @impl true
  def init(nil) do
    port = Application.fetch_env!(:tofu, :stun_port)

    # Packets are taken a batch at a time, so that a flood of them waits in the
    # socket rather than filling this process's mailbox.
    {:ok, socket} = :gen_udp.open(port, [:binary, active: 100])
    Logger.info("STUN and TURN listening on UDP #{port}.")
    {:ok, socket}
  end

  @impl true
  def handle_info({:udp, socket, address, port, packet}, socket) do
    client = %Client{transport: :udp, address: {address, port}, socket: socket}
    Tofu.TURN.handle(packet, client)
    {:noreply, socket}
  end

  def handle_info({:udp_passive, socket}, socket) do
    :inet.setopts(socket, active: 100)
    {:noreply, socket}
  end
end
