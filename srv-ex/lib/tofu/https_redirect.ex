defmodule Tofu.HTTPSRedirect do
  @moduledoc """
  Answers HTTP on port 80: redirects to HTTPS, except for the ACME challenges
  that Let's Encrypt fetches to renew the certificate. certbot writes them
  under `ACME_CHALLENGE_ROOT`.
  """

  use Plug.Builder

  plug :acme_challenge
  plug :redirect

  defp acme_challenge(conn, _opts) do
    case Application.fetch_env!(:tofu, :acme_challenge_root) do
      nil ->
        conn

      root ->
        Plug.Static.call(
          conn,
          Plug.Static.init(
            at: "/.well-known/acme-challenge",
            from: Path.join(root, ".well-known/acme-challenge")
          )
        )
    end
  end

  defp redirect(conn, _opts) do
    url =
      "https://#{conn.host}#{conn.request_path}" <>
        if(conn.query_string == "", do: "", else: "?" <> conn.query_string)

    conn
    |> put_resp_header("location", url)
    |> send_resp(301, "")
    |> halt()
  end
end
