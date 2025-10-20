#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  (cd srv/ && GOOS=linux GOARCH=386 go build -o server)

  scp srv/server $IP:/tmp/server
  ssh $IP "sudo mv /tmp/server /var/tofu/app/server"

  ssh $IP "sudo systemctl restart tofu-app.service"
)
