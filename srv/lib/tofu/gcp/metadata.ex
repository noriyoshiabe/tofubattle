defmodule Tofu.GCP.Metadata do
  @moduledoc """
  Reads the project, the instance and an access token for the instance's
  service account from the GCE metadata server. The values are fetched when
  first needed and cached; the token is fetched again shortly before it
  expires.
  """

  use GenServer

  @base_url "http://metadata.google.internal/computeMetadata/v1"
  @token_margin_seconds 60

  def start_link(_arg), do: GenServer.start_link(__MODULE__, nil, name: __MODULE__)

  def project_id, do: GenServer.call(__MODULE__, {:value, "project/project-id"})

  def instance_id, do: GenServer.call(__MODULE__, {:value, "instance/id"})

  @doc """
  Returns the zone name, such as "us-west1-b".
  """
  def zone do
    with {:ok, zone} <- GenServer.call(__MODULE__, {:value, "instance/zone"}) do
      # The metadata server answers "projects/<number>/zones/<zone>".
      {:ok, zone |> String.split("/") |> List.last()}
    end
  end

  def access_token, do: GenServer.call(__MODULE__, :access_token)

  @impl true
  def init(nil), do: {:ok, %{values: %{}, token: nil, token_expires_at: 0}}

  @impl true
  def handle_call({:value, path}, _from, state) do
    case state.values do
      %{^path => value} ->
        {:reply, {:ok, value}, state}

      _ ->
        case get(path) do
          {:ok, value} -> {:reply, {:ok, value}, put_in(state.values[path], value)}
          error -> {:reply, error, state}
        end
    end
  end

  def handle_call(:access_token, _from, state) do
    now = System.os_time(:second)

    if state.token && now < state.token_expires_at do
      {:reply, {:ok, state.token}, state}
    else
      with {:ok, body} <- get("instance/service-accounts/default/token"),
           {:ok, %{"access_token" => token, "expires_in" => expires_in}} <- JSON.decode(body) do
        expires_at = now + expires_in - @token_margin_seconds
        {:reply, {:ok, token}, %{state | token: token, token_expires_at: expires_at}}
      else
        error -> {:reply, {:error, error}, state}
      end
    end
  end

  defp get(path) do
    case Req.get(@base_url <> "/" <> path,
           headers: [{"metadata-flavor", "Google"}],
           decode_body: false,
           retry: false,
           receive_timeout: 2000
         ) do
      {:ok, %{status: 200, body: body}} -> {:ok, body}
      {:ok, response} -> {:error, {:status, response.status}}
      {:error, reason} -> {:error, reason}
    end
  end
end
