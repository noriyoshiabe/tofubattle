defmodule Tofu.STUN do
  @moduledoc """
  STUN messages (RFC 8489), with the methods and attributes of TURN (RFC 8656).

  A message is decoded into a struct whose attributes are a list of
  `{name, value}` in the order they came. The attributes this server uses get
  an atom name and a decoded value, such as `{:xor_peer_address, {ip, port}}`;
  the others keep their type number and raw value.

  Messages are always encoded with FINGERPRINT, and with MESSAGE-INTEGRITY when
  a key is given. MESSAGE-INTEGRITY-SHA256 and the password algorithms of RFC
  8489 are not supported: browsers use the HMAC-SHA1 MESSAGE-INTEGRITY with
  the MD5 key of the long-term credential mechanism.
  """

  import Bitwise

  defstruct [:class, :method, :transaction_id, attributes: [], integrity: nil]

  # The fixed value in every STUN message since RFC 5389, which tells STUN
  # from other protocols and is XORed into the addresses.
  @magic_cookie 0x2112A442

  @fingerprint_xor 0x5354554E

  @classes %{request: 0b00, indication: 0b01, success: 0b10, error: 0b11}

  @methods %{
    binding: 0x001,
    allocate: 0x003,
    refresh: 0x004,
    send: 0x006,
    data: 0x007,
    create_permission: 0x008,
    channel_bind: 0x009
  }

  @attributes %{
    username: 0x0006,
    message_integrity: 0x0008,
    error_code: 0x0009,
    unknown_attributes: 0x000A,
    channel_number: 0x000C,
    lifetime: 0x000D,
    xor_peer_address: 0x0012,
    data: 0x0013,
    realm: 0x0014,
    nonce: 0x0015,
    xor_relayed_address: 0x0016,
    requested_address_family: 0x0017,
    requested_transport: 0x0019,
    xor_mapped_address: 0x0020,
    software: 0x8022,
    fingerprint: 0x8028
  }

  @attribute_names Map.new(@attributes, fn {name, type} -> {type, name} end)

  @error_reasons %{
    400 => "Bad Request",
    401 => "Unauthenticated",
    403 => "Forbidden",
    420 => "Unknown Attribute",
    437 => "Allocation Mismatch",
    438 => "Stale Nonce",
    440 => "Address Family not Supported",
    441 => "Wrong Credentials",
    442 => "Unsupported Transport Protocol",
    486 => "Allocation Quota Reached",
    500 => "Server Error",
    508 => "Insufficient Capacity"
  }

  @doc """
  Decodes a STUN message, or returns `:error` for anything else.

  The attributes after MESSAGE-INTEGRITY, other than FINGERPRINT, are dropped
  as RFC 8489 (14.5) requires. A FINGERPRINT that does not match makes the
  message invalid.
  """
  def decode(
        <<0::2, type::14, length::16, @magic_cookie::32, transaction_id::binary-12, body::binary>> =
          packet
      )
      when byte_size(body) == length and rem(length, 4) == 0 do
    {class, method} = decode_type(type)
    message = %__MODULE__{class: class, method: method, transaction_id: transaction_id}

    with {:ok, raw_attributes} <- split_attributes(body, []),
         :ok <- check_fingerprint(packet, raw_attributes) do
      {:ok, decode_attributes(message, raw_attributes, packet)}
    end
  end

  def decode(_packet), do: :error

  @doc """
  Encodes `message`, signed with `key` when it is given.
  """
  def encode(%__MODULE__{} = message, key \\ nil) do
    type = encode_type(message.class, message.method)

    attributes =
      for {name, value} <- message.attributes,
          into: <<>>,
          do: encode_attribute(name, value, message.transaction_id)

    header = fn attributes_length ->
      <<type::16, attributes_length::16, @magic_cookie::32, message.transaction_id::binary>>
    end

    # MESSAGE-INTEGRITY and FINGERPRINT are computed over the message as it is
    # before them, but with the length in the header already counting them
    # (RFC 8489, 14.5 and 14.7).
    attributes =
      if key do
        hmac = :crypto.mac(:hmac, :sha, key, [header.(byte_size(attributes) + 24), attributes])
        attributes <> <<@attributes.message_integrity::16, 20::16, hmac::binary>>
      else
        attributes
      end

    crc = :erlang.crc32([header.(byte_size(attributes) + 8), attributes])

    header.(byte_size(attributes) + 8) <>
      attributes <> <<@attributes.fingerprint::16, 4::16, bxor(crc, @fingerprint_xor)::32>>
  end

  @doc """
  Tells whether the message has a MESSAGE-INTEGRITY made with `key`.
  """
  def valid_integrity?(%__MODULE__{integrity: {hmac, signed}}, key) do
    :crypto.hash_equals(hmac, :crypto.mac(:hmac, :sha, key, signed))
  end

  def valid_integrity?(%__MODULE__{integrity: nil}, _key), do: false

  @doc """
  Returns the value of the first attribute named `name`, or nil.
  """
  def get(%__MODULE__{attributes: attributes}, name) do
    case List.keyfind(attributes, name, 0) do
      {^name, value} -> value
      nil -> nil
    end
  end

  def get_all(%__MODULE__{attributes: attributes}, name) do
    for {^name, value} <- attributes, do: value
  end

  @doc """
  Returns the types of the comprehension-required attributes (below 0x8000)
  that this server does not know, which a request must be rejected for with
  420 (RFC 8489, 6.3.1).
  """
  def unknown_required_attributes(%__MODULE__{attributes: attributes}) do
    for {type, _value} <- attributes, is_integer(type), type < 0x8000, do: type
  end

  @doc """
  Builds a success response to `request`.
  """
  def success(%__MODULE__{} = request, attributes \\ []) do
    %__MODULE__{
      class: :success,
      method: request.method,
      transaction_id: request.transaction_id,
      attributes: attributes
    }
  end

  @doc """
  Builds an error response to `request` with the error `code`.
  """
  def error(%__MODULE__{} = request, code, attributes \\ []) do
    %__MODULE__{
      class: :error,
      method: request.method,
      transaction_id: request.transaction_id,
      attributes: [{:error_code, code} | attributes]
    }
  end

  def indication(method, attributes) do
    %__MODULE__{
      class: :indication,
      method: method,
      transaction_id: :crypto.strong_rand_bytes(12),
      attributes: attributes
    }
  end

  def request(method, attributes \\ [], transaction_id \\ :crypto.strong_rand_bytes(12)) do
    %__MODULE__{
      class: :request,
      method: method,
      transaction_id: transaction_id,
      attributes: attributes
    }
  end

  @doc """
  Builds a Binding request, as a client would send.
  """
  def binding_request(transaction_id \\ :crypto.strong_rand_bytes(12)) do
    request(:binding, [], transaction_id) |> encode()
  end

  # The message type interleaves the class bits C1 and C0 into the method bits
  # M11 to M0 as M11..M7 C1 M6..M4 C0 M3..M0 (RFC 8489, 5).
  defp decode_type(type) do
    class = (type >>> 4 &&& 0b01) ||| (type >>> 7 &&& 0b10)
    method = (type &&& 0x000F) ||| (type >>> 1 &&& 0x0070) ||| (type >>> 2 &&& 0x0F80)
    {key_for(@classes, class), key_for(@methods, method)}
  end

  defp encode_type(class, method) do
    c = Map.fetch!(@classes, class)
    m = if is_integer(method), do: method, else: Map.fetch!(@methods, method)

    (m &&& 0x000F) ||| (m &&& 0x0070) <<< 1 ||| (m &&& 0x0F80) <<< 2 ||| (c &&& 0b01) <<< 4 |||
      (c &&& 0b10) <<< 7
  end

  defp key_for(map, value) do
    Enum.find_value(map, value, fn {k, v} -> if v == value, do: k end)
  end

  # Each attribute is padded to 4 bytes, and the padding is not counted in its
  # length.
  defp split_attributes(<<>>, acc), do: {:ok, Enum.reverse(acc)}

  defp split_attributes(<<type::16, length::16, rest::binary>> = attributes, acc) do
    padding = rem(4 - rem(length, 4), 4)

    case rest do
      <<value::binary-size(^length), _padding::binary-size(^padding), rest::binary>> ->
        offset = byte_size(attributes)
        split_attributes(rest, [{type, value, offset} | acc])

      _ ->
        :error
    end
  end

  defp split_attributes(_attributes, _acc), do: :error

  defp check_fingerprint(packet, raw_attributes) do
    case List.last(raw_attributes) do
      {0x8028, <<fingerprint::32>>, _} ->
        signed = binary_part(packet, 0, byte_size(packet) - 8)

        if bxor(:erlang.crc32(signed), @fingerprint_xor) == fingerprint,
          do: :ok,
          else: :error

      _ ->
        :ok
    end
  end

  defp decode_attributes(message, raw_attributes, packet) do
    {attributes, integrity} =
      Enum.reduce_while(raw_attributes, {[], nil}, fn
        {0x0008, hmac, remaining}, {acc, nil} ->
          {:halt, {acc, {hmac, signed_part(packet, remaining)}}}

        {0x8028, _value, _}, acc ->
          {:halt, acc}

        {type, value, _}, {acc, nil} ->
          {:cont, {[decode_attribute(type, value, message.transaction_id) | acc], nil}}
      end)

    %{message | attributes: Enum.reverse(attributes), integrity: integrity}
  end

  # The HMAC of MESSAGE-INTEGRITY covers the message up to the attribute, with
  # the length in the header set as if the message ended right after it.
  # `remaining` is the size of the attributes from MESSAGE-INTEGRITY on.
  defp signed_part(packet, remaining) do
    <<type::16, _length::16, rest::binary>> = packet
    before = byte_size(packet) - remaining
    attributes = binary_part(rest, 16, before - 20)
    [<<type::16, byte_size(attributes) + 24::16>>, binary_part(rest, 0, 16), attributes]
  end

  defp decode_attribute(type, value, transaction_id) do
    case Map.fetch(@attribute_names, type) do
      {:ok, name} -> {name, decode_value(name, value, transaction_id)}
      :error -> {type, value}
    end
  end

  defp decode_value(name, value, transaction_id)
       when name in [:xor_peer_address, :xor_relayed_address, :xor_mapped_address] do
    decode_xor_address(value, transaction_id)
  end

  defp decode_value(:channel_number, <<number::16, _::16>>, _), do: number
  defp decode_value(:lifetime, <<seconds::32>>, _), do: seconds
  defp decode_value(:requested_transport, <<protocol::8, _::24>>, _), do: protocol
  defp decode_value(:requested_address_family, <<family::8, _::24>>, _), do: family

  defp decode_value(:error_code, <<_::21, class::3, number::8, _reason::binary>>, _),
    do: class * 100 + number

  defp decode_value(_name, value, _), do: value

  defp encode_attribute(name, value, transaction_id) do
    type = if is_integer(name), do: name, else: Map.fetch!(@attributes, name)
    value = encode_value(name, value, transaction_id)
    padding = rem(4 - rem(byte_size(value), 4), 4)
    <<type::16, byte_size(value)::16, value::binary, 0::size(padding * 8)>>
  end

  defp encode_value(name, address, transaction_id)
       when name in [:xor_peer_address, :xor_relayed_address, :xor_mapped_address] do
    encode_xor_address(address, transaction_id)
  end

  defp encode_value(:channel_number, number, _), do: <<number::16, 0::16>>
  defp encode_value(:lifetime, seconds, _), do: <<seconds::32>>
  defp encode_value(:requested_transport, protocol, _), do: <<protocol::8, 0::24>>
  defp encode_value(:requested_address_family, family, _), do: <<family::8, 0::24>>

  defp encode_value(:error_code, code, _) do
    <<0::21, div(code, 100)::3, rem(code, 100)::8, Map.get(@error_reasons, code, "")::binary>>
  end

  defp encode_value(:unknown_attributes, types, _), do: for(t <- types, into: <<>>, do: <<t::16>>)
  defp encode_value(_name, value, _) when is_binary(value), do: value

  # The port is XORed with the top 16 bits of the magic cookie, and the address
  # with the magic cookie, followed by the transaction ID for IPv6 (RFC 8489,
  # 14.2).
  defp encode_xor_address({address, port}, transaction_id) do
    {family, address} =
      case address do
        {_, _, _, _} -> {0x01, ipv4(address)}
        {_, _, _, _, _, _, _, _} -> {0x02, ipv6(address)}
      end

    <<0::8, family::8, bxor(port, @magic_cookie >>> 16)::16,
      xor_with_cookie(address, transaction_id)::binary>>
  end

  defp decode_xor_address(<<_::8, family::8, x_port::16, x_address::binary>>, transaction_id)
       when (family == 0x01 and byte_size(x_address) == 4) or
              (family == 0x02 and byte_size(x_address) == 16) do
    port = bxor(x_port, @magic_cookie >>> 16)

    address =
      case xor_with_cookie(x_address, transaction_id) do
        <<a, b, c, d>> -> {a, b, c, d}
        ipv6 -> List.to_tuple(for <<part::16 <- ipv6>>, do: part)
      end

    {address, port}
  end

  defp decode_xor_address(_value, _transaction_id), do: nil

  defp xor_with_cookie(address, transaction_id) do
    mask = <<@magic_cookie::32, transaction_id::binary>>
    :crypto.exor(address, binary_part(mask, 0, byte_size(address)))
  end

  defp ipv4({a, b, c, d}), do: <<a, b, c, d>>

  defp ipv6(address), do: for(part <- Tuple.to_list(address), into: <<>>, do: <<part::16>>)
end
