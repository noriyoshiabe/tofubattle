#!/usr/bin/env bash

set -e

(
  cd `dirname $0`

  ssh $IP "sudo apt install rsync"
  ssh $IP "sudo mkdir -p /var/tofu && sudo chown $USER:$USER /var/tofu"

  ssh $IP "sudo apt install redis-server -y"

  scp tofu-web.service $IP:/tmp/tofu-web.service
  ssh $IP "sudo cp /tmp/tofu-web.service /etc/systemd/system"
  ssh $IP "sudo chown root:root /etc/systemd/system/tofu-web.service"
  ssh $IP "sudo chmod 644 /etc/systemd/system/tofu-web.service"
  ssh $IP "sudo systemctl daemon-reload"
  ssh $IP "sudo systemctl enable tofu-web.service"
)
