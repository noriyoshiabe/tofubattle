#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  (cd srv/stun/ && GOOS=linux GOARCH=386 go build -o server)

  scp srv/stun/server $IP:/tmp/server
  ssh $IP "sudo mv /tmp/server /var/tofu/stun/server"

  ssh $IP "sudo systemctl restart tofu-stun.service"
)
