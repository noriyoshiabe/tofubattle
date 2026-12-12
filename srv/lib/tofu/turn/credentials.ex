defmodule Tofu.TURN.Credentials do
  @moduledoc """
  The TURN credentials, issued by the API and checked by the TURN server with
  a shared secret, so that the server keeps no record of them (draft-uberti-
  behave-turn-rest):

    * username: `<expiry in Unix time>:<random ID>`
    * password: `base64(HMAC-SHA1(secret, username))`

  The expiry is checked only when an allocation is made, so that a match does
  not break when the credentials expire in the middle of it. The requests on
  an allocation are checked to be signed by the user who made it.

  The nonce carries its issue time and an HMAC of it, and so needs no state
  either.
  """

  @ttl_seconds 3600

  # Long enough that a client never has to get a new nonce in a match. A nonce
  # only guards against replay, which would gain nothing more than the
  # credentials already give.
  @nonce_ttl_seconds 24 * 3600

  def issue(now \\ System.os_time(:second)) do
    username = "#{now + @ttl_seconds}:#{Base.url_encode64(:crypto.strong_rand_bytes(9))}"
    %{username: username, credential: password(username), ttl: @ttl_seconds}
  end

  def password(username) do
    :crypto.mac(:hmac, :sha, secret(), username) |> Base.encode64()
  end

  @doc """
  The key of the long-term credential mechanism (RFC 8489, 9.2.2), which
  MESSAGE-INTEGRITY is made with.
  """
  def key(username) do
    :crypto.hash(:md5, [username, ":", realm(), ":", password(username)])
  end

  def expired?(username, now \\ System.os_time(:second)) do
    case Integer.parse(username) do
      {expiry, ":" <> _} -> expiry <= now
      _ -> true
    end
  end

  def nonce(now \\ System.os_time(:second)) do
    issued = Integer.to_string(now)
    issued <> ":" <> nonce_mac(issued)
  end

  def valid_nonce?(nonce, now \\ System.os_time(:second)) do
    with [issued, mac] <- String.split(nonce, ":"),
         true <- :crypto.hash_equals(nonce_mac(issued), mac),
         {issued_at, ""} <- Integer.parse(issued) do
      now - issued_at < @nonce_ttl_seconds
    else
      _ -> false
    end
  rescue
    # hash_equals raises on binaries of different sizes.
    ArgumentError -> false
  end

  def realm, do: Application.fetch_env!(:tofu, :turn_realm)

  defp nonce_mac(issued) do
    :crypto.mac(:hmac, :sha, secret(), "nonce:" <> issued) |> Base.encode16(case: :lower)
  end

  defp secret, do: Application.fetch_env!(:tofu, :turn_secret)
end
