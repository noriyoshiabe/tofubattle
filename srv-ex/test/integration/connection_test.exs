defmodule TofuTest.ConnectionTest do
  use TofuTest.IntegrationCase

  test "a client is registered once identified" do
    c = Client.new() |> Client.connect(Servers.address(1)) |> Client.identify()

    wait_msec(100)

    assert Admin.client_ids() == [c.id]
  end

  test "a second connection with the same ID closes the first one" do
    c1 = Client.new() |> Client.connect(Servers.address(1)) |> Client.identify()

    wait_msec(100)

    c2 = Client.new(c1.id, c1.nickname) |> Client.connect(Servers.address(1)) |> Client.identify()

    wait_msec(100)

    assert Client.receive_message(c1) == {:error, :closed}
    assert Admin.client_ids() == [c2.id]
  end

  if Servers.go?() do
    # The Go server tells the other server to close the old connection only if
    # it was made in the same second as the new one.
    @tag skip: "The Go server closes the old connection on another server only by chance."
  end

  test "a second connection with the same ID on another server closes the first one" do
    c1 = Client.new() |> Client.connect(Servers.address(1)) |> Client.identify()

    wait_msec(100)

    c2 = Client.new(c1.id, c1.nickname) |> Client.connect(Servers.address(2)) |> Client.identify()

    wait_msec(100)

    assert Client.receive_message(c1) == {:error, :closed}
    assert Admin.client_ids() == [c2.id]
  end
end
