# Builds the release for production (Debian 12 on amd64) and exports the
# tarball. Run from the repository root, since mix.exs reads the version from
# the frontend's package.json:
#
#   docker build --platform linux/amd64 -f srv/Dockerfile \
#     --output type=local,dest=srv/_release .
#
# The image tag must match mise.toml so that development and production run the
# same Erlang/OTP and Elixir.

FROM hexpm/elixir:1.20.5-erlang-29.2-debian-bookworm-20261123 AS build

ENV MIX_ENV=prod

# On Apple silicon the amd64 image runs under QEMU, where the BEAM JIT fails to
# start unless its code is mapped in a single region.
ENV ERL_FLAGS="+JMsingle true"
WORKDIR /build
COPY package.json ./

WORKDIR /build/srv
COPY srv/mix.exs srv/mix.lock ./
RUN mix deps.get --only prod && mix deps.compile

COPY srv/config config
COPY srv/lib lib
COPY srv/rel rel
RUN mix release

FROM scratch
COPY --from=build /build/srv/_build/prod/tofu-*.tar.gz /
