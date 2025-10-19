#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  (cd srv/stun/ && GOOS=linux GOARCH=386 go build -o server)

  scp srv/stun/server $IP:/var/tofu/stun/server

  ssh $IP "sudo systemctl restart tofu-stun.service"
)
