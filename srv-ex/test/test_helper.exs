# Integration tests need a server and run only with `mix test --include
# integration`. See TofuTest.Servers for which servers they connect to.
ExUnit.start(exclude: [:integration])
