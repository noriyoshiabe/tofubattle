defmodule Tofu.STUNTest do
  use ExUnit.Case, async: true

  alias Tofu.STUN

  # The test vectors of RFC 5769, 2.2 and 2.3: the transaction ID, and the
  # address and port as XOR-MAPPED-ADDRESS.
  @transaction_id <<0xB7, 0xE7, 0xA7, 0x01, 0xBC, 0x34, 0xD6, 0x86, 0xFA, 0x87, 0xDF, 0xAE>>

  # The sample request of RFC 5769, 2.1, signed with a short-term credential
  # whose key is the password itself.
  @sample_request <<0x00, 0x01, 0x00, 0x58, 0x21, 0x12, 0xA4, 0x42, 0xB7, 0xE7, 0xA7, 0x01, 0xBC,
                    0x34, 0xD6, 0x86, 0xFA, 0x87, 0xDF, 0xAE, 0x80, 0x22, 0x00, 0x10, 0x53, 0x54,
                    0x55, 0x4E, 0x20, 0x74, 0x65, 0x73, 0x74, 0x20, 0x63, 0x6C, 0x69, 0x65, 0x6E,
                    0x74, 0x00, 0x24, 0x00, 0x04, 0x6E, 0x00, 0x01, 0xFF, 0x80, 0x29, 0x00, 0x08,
                    0x93, 0x2F, 0xF9, 0xB1, 0x51, 0x26, 0x3B, 0x36, 0x00, 0x06, 0x00, 0x09, 0x65,
                    0x76, 0x74, 0x6A, 0x3A, 0x68, 0x36, 0x76, 0x59, 0x20, 0x20, 0x20, 0x00, 0x08,
                    0x00, 0x14, 0x9A, 0xEA, 0xA7, 0x0C, 0xBF, 0xD8, 0xCB, 0x56, 0x78, 0x1E, 0xF2,
                    0xB5, 0xB2, 0xD3, 0xF2, 0x49, 0xC1, 0xB5, 0x71, 0xA2, 0x80, 0x28, 0x00, 0x04,
                    0xE5, 0x7A, 0x3B, 0xCF>>
  @sample_password "VOkJxbRl1RmTxUk/WvJxBt"

  test "decodes the sample request of RFC 5769 and checks its MESSAGE-INTEGRITY" do
    assert {:ok, message} = STUN.decode(@sample_request)
    assert message.class == :request
    assert message.method == :binding
    assert message.transaction_id == @transaction_id
    assert STUN.get(message, :username) == "evtj:h6vY"
    assert STUN.get(message, :software) == "STUN test client"
    assert STUN.valid_integrity?(message, @sample_password)
    refute STUN.valid_integrity?(message, "wrong")
  end

  test "rejects a message whose FINGERPRINT does not match" do
    size = byte_size(@sample_request) - 1
    <<body::binary-size(^size), last>> = @sample_request
    assert STUN.decode(body <> <<Bitwise.bxor(last, 1)>>) == :error
  end

  test "decodes XOR-MAPPED-ADDRESS of the sample responses of RFC 5769 for IPv4 and IPv6" do
    ipv4 =
      <<0x0101::16, 12::16, 0x2112A442::32, @transaction_id::binary, 0x0020::16, 8::16, 0x00,
        0x01, 0xA1, 0x47, 0xE1, 0x12, 0xA6, 0x43>>

    assert {:ok, message} = STUN.decode(ipv4)
    assert message.class == :success
    assert STUN.get(message, :xor_mapped_address) == {{192, 0, 2, 1}, 32853}

    ipv6 =
      <<0x0101::16, 24::16, 0x2112A442::32, @transaction_id::binary, 0x0020::16, 20::16, 0x00,
        0x02, 0xA1, 0x47, 0x01, 0x13, 0xA9, 0xFA, 0xA5, 0xD3, 0xF1, 0x79, 0xBC, 0x25, 0xF4, 0xB5,
        0xBE, 0xD2, 0xB9, 0xD9>>

    assert {:ok, message} = STUN.decode(ipv6)

    assert STUN.get(message, :xor_mapped_address) ==
             {{0x2001, 0x0DB8, 0x1234, 0x5678, 0x0011, 0x2233, 0x4455, 0x6677}, 32853}
  end

  test "an encoded message decodes to the same attributes, with its MESSAGE-INTEGRITY" do
    attributes = [
      {:username, "user"},
      {:realm, "tofu"},
      {:nonce, "abc"},
      {:lifetime, 600},
      {:requested_transport, 17},
      {:channel_number, 0x4001},
      {:xor_peer_address, {{203, 0, 113, 5}, 50000}},
      {:xor_peer_address, {{198, 51, 100, 7}, 1}},
      {:data, <<1, 2, 3>>}
    ]

    request = STUN.request(:create_permission, attributes, @transaction_id)
    {:ok, decoded} = request |> STUN.encode("key") |> STUN.decode()

    assert decoded.class == :request
    assert decoded.method == :create_permission
    assert decoded.attributes == attributes
    assert STUN.valid_integrity?(decoded, "key")
    assert STUN.get_all(decoded, :xor_peer_address) |> length() == 2
  end

  test "an error response carries its code" do
    request = STUN.request(:allocate)

    {:ok, decoded} =
      request |> STUN.error(401, [{:realm, "tofu"}]) |> STUN.encode() |> STUN.decode()

    assert decoded.class == :error
    assert decoded.method == :allocate
    assert STUN.get(decoded, :error_code) == 401
    assert STUN.get(decoded, :realm) == "tofu"
    refute STUN.valid_integrity?(decoded, "key")
  end

  test "unknown comprehension-required attributes are reported, optional ones are not" do
    request = STUN.request(:allocate, [{0x001A, <<>>}, {0x8029, <<0::64>>}])
    {:ok, decoded} = request |> STUN.encode() |> STUN.decode()
    assert STUN.unknown_required_attributes(decoded) == [0x001A]
  end

  test "other packets are not STUN" do
    assert STUN.decode(<<>>) == :error
    assert STUN.decode(<<0x00, 0x01>>) == :error
    # A Binding request of the old RFC 3489, without the magic cookie.
    assert STUN.decode(<<0x0001::16, 0::16, 0::32, @transaction_id::binary>>) == :error
    # ChannelData.
    assert STUN.decode(<<0x4000::16, 20::16, 0::160>>) == :error
  end
end
