defmodule Tofu.Admin.Stat do
  @moduledoc """
  The machine and BEAM statistics shown on the admin pages, gathered from
  every node.
  """

  alias Tofu.{Clients, Room}

  @mb 1024 * 1024

  def vm, do: from_all_nodes(:vm_sections)

  def beam, do: from_all_nodes(:beam_sections)

  defp from_all_nodes(function) do
    nodes = [node() | Node.list()]

    nodes
    |> :erpc.multicall(__MODULE__, function, [], 10_000)
    |> Enum.zip(nodes)
    |> Enum.map(fn
      {{:ok, sections}, node} -> %{name: name(node), sections: sections}
      {error, node} -> %{name: name(node), sections: [{"error", inspect(error)}]}
    end)
  end

  @doc false
  def vm_sections do
    [
      {"vmstat", command("vmstat", ["1", "3"])},
      {"/proc/meminfo", read("/proc/meminfo")},
      {"df", command("df", [])}
    ]
  end

  @doc false
  def beam_sections do
    memory =
      for {type, bytes} <- :erlang.memory() do
        "#{String.pad_trailing(to_string(type), 14)} #{Float.round(bytes / @mb, 1)} MB"
      end

    {uptime_ms, _since_last_call} = :erlang.statistics(:wall_clock)

    system = [
      "otp_release    #{:erlang.system_info(:otp_release)}",
      "elixir         #{System.version()}",
      "uptime         #{div(uptime_ms, 1000)} s",
      "schedulers     #{:erlang.system_info(:schedulers_online)}",
      "run_queue      #{:erlang.statistics(:run_queue)}",
      "processes      #{:erlang.system_info(:process_count)}",
      "ports          #{:erlang.system_info(:port_count)}"
    ]

    tofu = [
      "clients        #{length(Clients.list())}",
      "rooms          #{length(Room.ids())}"
    ]

    [
      {"memory", Enum.join(memory, "\n")},
      {"system", Enum.join(system, "\n")},
      {"tofu", Enum.join(tofu, "\n")}
    ]
  end

  defp name(node) do
    {:ok, hostname} = :erpc.call(node, :inet, :gethostname, [])
    "#{hostname} (#{node})"
  end

  defp command(command, args) do
    {output, _status} = System.cmd(command, args, stderr_to_stdout: true)
    output
  rescue
    error -> "#{command} failed: #{Exception.message(error)}"
  end

  defp read(path) do
    case File.read(path) do
      {:ok, text} -> text
      {:error, reason} -> "#{path}: #{:file.format_error(reason)}"
    end
  end
end
