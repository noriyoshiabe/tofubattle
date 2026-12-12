defmodule TofuTest.HTTP do
  @moduledoc false

  alias TofuTest.Servers

  def get_json!(path, opts \\ []) do
    # The Go server answers JSON as text/plain, so it is decoded here.
    req_opts = [decode_body: false, retry: false] ++ Keyword.take(opts, [:params, :auth])

    Req.get!(Servers.url(1) <> path, req_opts)
    |> Map.fetch!(:body)
    |> JSON.decode!()
  end
end
