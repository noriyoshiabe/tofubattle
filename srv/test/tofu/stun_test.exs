defmodule Tofu.STUNTest do
  use ExUnit.Case, async: true

  alias Tofu.STUN

  # The test vectors of RFC 5769, 2.2 and 2.3: the transaction ID, and the
  # address and port as XOR-MAPPED-ADDRESS.
  @transaction_id <<0xB7, 0xE7, 0xA7, 0x01, 0xBC, 0x34, 0xD6, 0x86, 0xFA, 0x87, 0xDF, 0xAE>>

  test "a Binding request gets the address and port it came from, for IPv4" do
    {:ok, response} = STUN.handle(STUN.binding_request(@transaction_id), {192, 0, 2, 1}, 32853)

    assert response ==
             <<0x0101::16, 12::16, 0x2112A442::32, @transaction_id::binary, 0x0020::16, 8::16,
               0x00, 0x01, 0xA1, 0x47, 0xE1, 0x12, 0xA6, 0x43>>
  end

  test "a Binding request gets the address and port it came from, for IPv6" do
    address = {0x2001, 0x0DB8, 0x1234, 0x5678, 0x0011, 0x2233, 0x4455, 0x6677}
    {:ok, response} = STUN.handle(STUN.binding_request(@transaction_id), address, 32853)

    assert response ==
             <<0x0101::16, 24::16, 0x2112A442::32, @transaction_id::binary, 0x0020::16, 20::16,
               0x00, 0x02, 0xA1, 0x47, 0x01, 0x13, 0xA9, 0xFA, 0xA5, 0xD3, 0xF1, 0x79, 0xBC, 0x25,
               0xF4, 0xB5, 0xBE, 0xD2, 0xB9, 0xD9>>
  end

  test "attributes in the request are ignored" do
    request = STUN.binding_request(@transaction_id) <> <<0x8028::16, 4::16, 0::32>>
    assert {:ok, _response} = STUN.handle(request, {192, 0, 2, 1}, 32853)
  end

  test "other packets are ignored" do
    assert STUN.handle(<<>>, {192, 0, 2, 1}, 32853) == :ignore
    assert STUN.handle(<<0x00, 0x01>>, {192, 0, 2, 1}, 32853) == :ignore
    # A Binding request of the old RFC 3489, without the magic cookie.
    assert STUN.handle(<<0x0001::16, 0::16, 0::32, @transaction_id::binary>>, {1, 2, 3, 4}, 1) ==
             :ignore
  end
end
