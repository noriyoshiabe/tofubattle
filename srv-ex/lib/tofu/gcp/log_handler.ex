defmodule Tofu.GCP.LogHandler do
  @moduledoc """
  A `:logger` handler that sends log events to Cloud Logging, added when
  `GCP_LOGGING=1`. The console handler stays, so the logs are also in journald
  when Cloud Logging cannot be reached.

  This handler only turns each event into a log entry and hands it to
  `Tofu.GCP.LogSender`, which sends the entries in batches. It runs in the
  process that logs, so it must not block.
  """

  alias Tofu.GCP.LogSender

  # Metadata that :logger and Elixir add on their own, which is not worth
  # sending with every entry.
  @internal_metadata [
    :time,
    :pid,
    :gl,
    :mfa,
    :file,
    :line,
    :domain,
    :report_cb,
    :error_logger,
    :logger_formatter,
    :application,
    :module,
    :function,
    :crash_reason,
    :initial_call,
    :ancestors,
    :callers,
    :http_request
  ]

  def log(event, _config) do
    # Errors while sending are logged by the sender. They are not sent, so that
    # a failing Cloud Logging does not feed itself.
    if self() != Process.whereis(LogSender) do
      LogSender.add(entry(event))
    end
  end

  @doc """
  Builds a Cloud Logging entry from a `:logger` event.
  """
  def entry(%{level: level, msg: msg, meta: meta}) do
    payload =
      meta
      |> Map.drop(@internal_metadata)
      |> Map.new(fn {key, value} -> {to_string(key), json_value(value)} end)
      |> Map.put("message", message(msg, meta))

    entry = %{
      "severity" => severity(level),
      "timestamp" => meta.time |> DateTime.from_unix!(:microsecond) |> DateTime.to_iso8601(),
      "jsonPayload" => payload
    }

    case meta do
      %{http_request: http_request} -> Map.put(entry, "httpRequest", http_request(http_request))
      _ -> entry
    end
  end

  defp message({:string, chardata}, _meta), do: IO.chardata_to_string(chardata)

  defp message({:report, report}, %{report_cb: report_cb}) when is_function(report_cb, 1) do
    {format, args} = report_cb.(report)
    format(format, args)
  end

  defp message({:report, report}, _meta), do: inspect(report)

  defp message({format, args}, _meta), do: format(format, args)

  defp format(format, args), do: format |> :io_lib.format(args) |> IO.chardata_to_string()

  defp severity(level) do
    level |> to_string() |> String.upcase()
  end

  # The field names of Cloud Logging's HttpRequest.
  defp http_request(request) do
    %{
      "requestMethod" => request.request_method,
      "requestUrl" => request.request_url,
      "status" => request.status,
      "responseSize" => to_string(request.response_size),
      "latency" => latency(request.latency_us),
      "remoteIp" => request.remote_ip,
      "userAgent" => request.user_agent
    }
  end

  # A Duration in seconds, such as "0.000150s". Cloud Logging rejects the
  # exponent notation ("1.5e-4s") that Float.to_string/1 gives for small
  # values, and with it the whole batch of entries.
  defp latency(latency_us) do
    :erlang.float_to_binary(latency_us / 1_000_000, decimals: 6) <> "s"
  end

  defp json_value(value) when is_binary(value) or is_number(value) or is_boolean(value), do: value
  defp json_value(nil), do: nil
  defp json_value(value) when is_atom(value), do: to_string(value)
  defp json_value(value), do: inspect(value)
end
