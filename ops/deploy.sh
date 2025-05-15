#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../
  yarn build
  rsync -av --delete dist/ $IP:/var/tofu/static

  (cd srv/ && GOOS=linux GOARCH=386 go build -o server)

  scp srv/server $IP:/tmp/server
  ssh $IP "mv /tmp/server /var/tofu/server"

  ssh $IP "sudo systemctl restart tofu-web.service"
)
