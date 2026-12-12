defmodule TofuTest.HTTP do
  @moduledoc false

  alias TofuTest.Servers

  def get_json!(path, opts \\ []) do
    req_opts = [retry: false] ++ Keyword.take(opts, [:params, :auth])
    Req.get!(Servers.url(1) <> path, req_opts).body
  end
end
