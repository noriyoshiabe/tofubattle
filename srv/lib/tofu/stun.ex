defmodule Tofu.STUN do
  @moduledoc """
  The STUN Binding method (RFC 8489), which tells a client the IP address and
  port it is seen from, for WebRTC to find its public address.

  Only Binding requests are answered, with a Binding success response that
  has the XOR-MAPPED-ADDRESS attribute. The other attributes of the request,
  such as FINGERPRINT, are ignored, and nothing else is answered.
  """

  import Bitwise

  # The fixed value in every STUN message since RFC 5389, which tells STUN
  # from other protocols and is XORed into the address.
  @magic_cookie 0x2112A442

  @binding_request 0x0001
  @binding_success_response 0x0101
  @xor_mapped_address 0x0020

  @doc """
  Returns the response to `packet` received from `address` and `port`, or
  `:ignore`.
  """
  def handle(
        <<@binding_request::16, _length::16, @magic_cookie::32, transaction_id::binary-12,
          _attributes::binary>>,
        address,
        port
      ) do
    attribute = xor_mapped_address(address, port, transaction_id)

    {:ok,
     <<@binding_success_response::16, byte_size(attribute)::16, @magic_cookie::32,
       transaction_id::binary, attribute::binary>>}
  end

  def handle(_packet, _address, _port), do: :ignore

  @doc """
  Builds a Binding request, as a client would send.
  """
  def binding_request(transaction_id \\ :crypto.strong_rand_bytes(12)) do
    <<@binding_request::16, 0::16, @magic_cookie::32, transaction_id::binary-12>>
  end

  # The port is XORed with the top 16 bits of the magic cookie, and the address
  # with the magic cookie, followed by the transaction ID for IPv6 (RFC 8489,
  # 14.2).
  defp xor_mapped_address(address, port, transaction_id) do
    {family, address} =
      case address do
        {_, _, _, _} -> {0x01, ipv4(address)}
        {_, _, _, _, _, _, _, _} -> {0x02, ipv6(address)}
      end

    mask = <<@magic_cookie::32, transaction_id::binary>>
    x_port = bxor(port, @magic_cookie >>> 16)
    x_address = :crypto.exor(address, binary_part(mask, 0, byte_size(address)))
    value = <<0::8, family::8, x_port::16, x_address::binary>>

    <<@xor_mapped_address::16, byte_size(value)::16, value::binary>>
  end

  defp ipv4({a, b, c, d}), do: <<a, b, c, d>>

  defp ipv6(address), do: for(part <- Tuple.to_list(address), into: <<>>, do: <<part::16>>)
end
