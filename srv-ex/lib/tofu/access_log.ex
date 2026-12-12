defmodule Tofu.AccessLog do
  @moduledoc """
  Logs each HTTP request when its response is sent. The request is attached
  as `:http_request` metadata, which the Cloud Logging handler sends as the
  entry's `httpRequest`.
  """

  @behaviour Plug

  require Logger

  import Plug.Conn

  @impl true
  def init(opts), do: opts

  @impl true
  def call(conn, _opts) do
    started_at = System.monotonic_time()

    register_before_send(conn, fn conn ->
      latency = System.monotonic_time() - started_at
      log(conn, System.convert_time_unit(latency, :native, :microsecond))
      conn
    end)
  end

  defp log(conn, latency_us) do
    size = if conn.resp_body, do: IO.iodata_length(conn.resp_body), else: 0
    url = request_url(conn)
    remote_ip = Tofu.Router.remote_ip(conn)
    user_agent = Tofu.Router.user_agent(conn)

    http_request = %{
      request_method: conn.method,
      request_url: url,
      status: conn.status,
      response_size: size,
      latency_us: latency_us,
      remote_ip: remote_ip,
      user_agent: user_agent
    }

    Logger.info(
      "#{conn.method} #{conn.status} #{size} B #{latency_us / 1000} ms #{url} #{remote_ip} #{user_agent}",
      http_request: http_request
    )
  end
end
