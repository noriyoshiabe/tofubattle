defmodule Tofu.TLSRouter do
  @moduledoc """
  The connection handler of port 443, which serves both HTTPS and TURN over
  TLS from the one external address.

  The two are told apart by the host name the client asks for with SNI: TURN
  clients connect to `TURN_HOST`, a subdomain of its own. The name is known as
  soon as the TLS handshake is done, before anything has been read from the
  connection, so the connection is handed over untouched to either Bandit's
  handler or `Tofu.TURN.StreamHandler`. Browsers do not send ALPN for TURN, and
  telling the protocols apart by the first bytes would leave bytes already
  read that Bandit has no way to take back.

  Bandit starts this module as its Thousand Island `handler_module`. Both
  handlers are GenServers made with `use ThousandIsland.Handler`, and this
  module runs the one chosen in its own process by passing every GenServer
  callback to it, with the state `{module, handler_state}`. The handshake is
  left to Bandit's handler, which receives the socket the same way for HTTPS
  as it would without this module.
  """

  use GenServer, restart: :temporary

  @http Bandit.DelegatingHandler
  @turn Tofu.TURN.StreamHandler

  def start_link({handler_options, genserver_options}) do
    GenServer.start_link(__MODULE__, handler_options, genserver_options)
  end

  @impl true
  def init(handler_options) do
    {:ok, state} = @http.init(handler_options)
    {:ok, {@http, state}}
  end

  # Thousand Island's first message, with the socket to handshake. Bandit's
  # handler answers it by handshaking and asking to continue with
  # :handle_connection, which is where the handlers part ways.
  @impl true
  def handle_info({:thousand_island_ready, _, _, _, _} = message, {@http, state}) do
    case @http.handle_info(message, state) do
      {:noreply, {socket, http_state}, {:continue, :handle_connection} = continue} ->
        if turn?(socket),
          do: {:noreply, {@turn, {socket, :tls}}, continue},
          else: {:noreply, {@http, {socket, http_state}}, continue}

      result ->
        wrap(@http, result)
    end
  end

  def handle_info(message, {module, state}), do: wrap(module, module.handle_info(message, state))

  @impl true
  def handle_continue(continue, {module, state}),
    do: wrap(module, module.handle_continue(continue, state))

  @impl true
  def handle_call(message, from, {module, state}),
    do: wrap(module, module.handle_call(message, from, state))

  @impl true
  def handle_cast(message, {module, state}), do: wrap(module, module.handle_cast(message, state))

  @impl true
  def terminate(reason, {module, state}), do: module.terminate(reason, state)

  defp turn?(%ThousandIsland.Socket{socket: raw_socket}) do
    host = Application.fetch_env!(:tofu, :turn_host) |> String.to_charlist()

    case :ssl.connection_information(raw_socket, [:sni_hostname]) do
      {:ok, [sni_hostname: ^host]} -> true
      _ -> false
    end
  end

  defp wrap(module, result) do
    case result do
      {:noreply, state} -> {:noreply, {module, state}}
      {:noreply, state, extra} -> {:noreply, {module, state}, extra}
      {:reply, reply, state} -> {:reply, reply, {module, state}}
      {:reply, reply, state, extra} -> {:reply, reply, {module, state}, extra}
      {:stop, reason, state} -> {:stop, reason, {module, state}}
      {:stop, reason, reply, state} -> {:stop, reason, reply, {module, state}}
    end
  end
end
