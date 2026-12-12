defmodule Tofu.GCP.LogHandlerTest do
  use ExUnit.Case

  require Logger

  alias Tofu.GCP.LogHandler

  # 2025-12-12T11:30:00.123456Z
  @time 1_765_539_000_123_456

  defmodule Capture do
    @moduledoc false
    def log(event, %{config: %{pid: pid}}), do: send(pid, {:log_event, event})
  end

  test "a log with metadata" do
    event = %{
      level: :info,
      msg: {:string, ["hello", ~c" world"]},
      meta: %{time: @time, client_id: "C1"}
    }

    assert LogHandler.entry(event) == %{
             "severity" => "INFO",
             "timestamp" => "2025-12-12T11:30:00.123456Z",
             "jsonPayload" => %{"message" => "hello world", "client_id" => "C1"}
           }
  end

  test "metadata that is not JSON is inspected" do
    event = %{level: :error, msg: {:string, "x"}, meta: %{time: @time, reason: {:shutdown, 1}}}

    assert %{"severity" => "ERROR", "jsonPayload" => %{"reason" => "{:shutdown, 1}"}} =
             LogHandler.entry(event)
  end

  test "an access log has its request as httpRequest" do
    http_request = %{
      request_method: "GET",
      request_url: "http://localhost/api/status",
      status: 200,
      response_size: 12,
      latency_us: 1500,
      remote_ip: "127.0.0.1",
      user_agent: "curl"
    }

    event = %{
      level: :info,
      msg: {:string, "GET 200"},
      meta: %{time: @time, http_request: http_request}
    }

    assert %{
             "httpRequest" => %{
               "requestMethod" => "GET",
               "requestUrl" => "http://localhost/api/status",
               "status" => 200,
               "responseSize" => "12",
               "latency" => "0.001500s",
               "remoteIp" => "127.0.0.1",
               "userAgent" => "curl"
             },
             "jsonPayload" => %{"message" => "GET 200"} = payload
           } = LogHandler.entry(event)

    refute Map.has_key?(payload, "http_request")
  end

  test "a short latency is not in exponent notation" do
    http_request = %{
      request_method: "GET",
      request_url: "http://localhost/api/status",
      status: 200,
      response_size: 12,
      latency_us: 150,
      remote_ip: "127.0.0.1",
      user_agent: "curl"
    }

    event = %{
      level: :info,
      msg: {:string, "GET 200"},
      meta: %{time: @time, http_request: http_request}
    }

    assert %{"httpRequest" => %{"latency" => "0.000150s"}} = LogHandler.entry(event)
  end

  test "a report is formatted with its report callback" do
    report_cb = fn %{count: count} -> {~c"count: ~p", [count]} end

    event = %{
      level: :notice,
      msg: {:report, %{count: 3}},
      meta: %{time: @time, report_cb: report_cb}
    }

    assert %{"severity" => "NOTICE", "jsonPayload" => %{"message" => "count: 3"}} =
             LogHandler.entry(event)
  end

  test "an event from Logger leaves out the metadata added by Logger" do
    :ok = :logger.add_handler(:capture, Capture, %{config: %{pid: self()}})
    on_exit(fn -> :logger.remove_handler(:capture) end)

    Logger.warning("Something happened.", client_id: "C1")

    assert_receive {:log_event, event}

    assert %{"severity" => "WARNING", "jsonPayload" => payload} = LogHandler.entry(event)
    assert payload == %{"message" => "Something happened.", "client_id" => "C1"}
  end
end
