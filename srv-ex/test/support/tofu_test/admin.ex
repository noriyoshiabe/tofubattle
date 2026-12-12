defmodule TofuTest.Admin do
  @moduledoc """
  Reads the server's internal state through the admin JSON API.

  The integration tests check the state only through this API, so that the same
  tests run against both the Go server and the Elixir server. The keys of the
  JSON (`ID`, `StageID`, `ClientCount` and so on) are the field names of the Go
  structs, and the Elixir server keeps them.
  """

  alias TofuTest.Servers

  @all 10_000

  def client_ids do
    get!("/admin/clients", per: @all)
    |> Map.fetch!("Clients")
    |> Enum.map(& &1["ID"])
  end

  def room_ids do
    get!("/admin/rooms", per: @all)
    |> Map.fetch!("Rooms")
    |> Enum.map(& &1["ID"])
  end

  @doc """
  Returns the room, or nil if it does not exist.
  """
  def room(room_id) do
    get!("/admin/rooms/#{room_id}")
  end

  def room_client_ids(room_id) do
    get!("/admin/rooms/#{room_id}/clients")
    |> Enum.map(& &1["ID"])
  end

  @doc """
  Returns the client waiting for a match by stage ID.
  """
  def reception do
    get!("/admin/match") |> Map.fetch!("Reception")
  end

  @doc """
  Returns the IDs of the stages that have rooms for matching.
  """
  def match_stage_ids do
    get!("/admin/match") |> Map.fetch!("RoomsByStageID") |> Map.keys()
  end

  def empty? do
    client_ids() == [] and room_ids() == [] and reception() == %{} and match_stage_ids() == []
  end

  defp get!(path, params \\ []) do
    Req.get!(Servers.url(1) <> path,
      params: params,
      auth: {:basic, Servers.admin_credentials()},
      # The Go server answers JSON as text/plain, so decode it here.
      decode_body: false,
      retry: false
    )
    |> Map.fetch!(:body)
    |> JSON.decode!()
  end
end
