defmodule Tofu.Router do
  use Plug.Router

  plug :match
  plug :dispatch

  get "/api/status" do
    conn
    |> put_resp_content_type("application/json")
    |> send_resp(200, JSON.encode!(%{app: "OK"}))
  end

  match _ do
    send_resp(conn, 404, "Not Found")
  end
end
