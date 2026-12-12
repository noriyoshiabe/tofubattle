defmodule Tofu.Admin.Load do
  @moduledoc """
  Puts load on the server on purpose, to check that the monitoring alerts
  fire. The admin endpoints that use it are enabled only with
  `ADMIN_TEST_ENABLED=1`.

  The busy processes and the allocated memory are owned by this process, so
  they outlive the request that made them. The memory is allocated in this
  process, so that only this process refers to it.
  """

  use Agent

  @mb 1024 * 1024
  @pressure_size 100 * @mb

  def start_link(_arg),
    do: Agent.start_link(fn -> %{busy: [], pressure: []} end, name: __MODULE__)

  @doc """
  Keeps one more scheduler busy. Each call adds a process that loops forever.
  """
  def busy do
    pid = spawn(&spin/0)
    Agent.update(__MODULE__, &%{&1 | busy: [pid | &1.busy]})
  end

  def cancel_busy do
    pids = Agent.get_and_update(__MODULE__, &{&1.busy, %{&1 | busy: []}})
    Enum.each(pids, &Process.exit(&1, :kill))
  end

  @doc """
  Allocates 100 MB more, and returns the memory usage.
  """
  def pressure do
    Agent.update(__MODULE__, fn state ->
      %{state | pressure: [:binary.copy("1", @pressure_size) | state.pressure]}
    end)

    memory_usage()
  end

  @doc """
  Releases the memory allocated by `pressure/0`, and returns the memory usage.
  """
  def cancel_pressure do
    Agent.update(__MODULE__, &%{&1 | pressure: []})

    # The large binaries are freed once nothing refers to them, which for this
    # process happens at its next garbage collection. It runs in a request
    # after the update, when the old state is no longer referred to.
    Agent.get(__MODULE__, fn _state -> :erlang.garbage_collect() end)
    memory_usage()
  end

  defp memory_usage do
    total = div(:erlang.memory(:total), @mb)
    binary = div(:erlang.memory(:binary), @mb)
    "total: #{total} MB, binary: #{binary} MB\n"
  end

  defp spin, do: spin()
end
