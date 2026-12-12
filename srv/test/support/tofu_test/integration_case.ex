defmodule TofuTest.IntegrationCase do
  @moduledoc """
  A test case that talks to a running server over WebSocket and HTTP.

  The tests share the server's state, so they never run concurrently. Instead
  of clearing the server between tests, each test waits until the server is
  empty: the clients of the previous test are disconnected when its process
  exits, and the server is expected to clean up after them.
  """

  use ExUnit.CaseTemplate

  alias TofuTest.Admin

  using do
    quote do
      @moduletag :integration

      import TofuTest.IntegrationCase
      alias TofuTest.{Admin, Client, Servers}
    end
  end

  setup do
    wait_until(&Admin.empty?/0, "The server is not empty before the test.")
    :ok
  end

  @doc """
  Retries `fun` until it returns true, for checks on state that the server
  updates after it has answered.
  """
  def wait_until(fun, message, timeout \\ 2000) do
    deadline = System.monotonic_time(:millisecond) + timeout
    do_wait_until(fun, message, deadline)
  end

  defp do_wait_until(fun, message, deadline) do
    cond do
      fun.() ->
        :ok

      System.monotonic_time(:millisecond) < deadline ->
        Process.sleep(20)
        do_wait_until(fun, message, deadline)

      true ->
        ExUnit.Assertions.flunk(message)
    end
  end

  def wait_msec(msec), do: Process.sleep(msec)

  @doc """
  Asserts that both lists have the same elements in any order.
  """
  defmacro assert_same_elements(left, right) do
    quote do
      assert Enum.sort(unquote(left)) == Enum.sort(unquote(right))
    end
  end
end
