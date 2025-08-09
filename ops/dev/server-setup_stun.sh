#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  ssh $IP "sudo mkdir -p /var/tofu/stun && sudo chown $USER:$USER /var/tofu/stun"
  ssh $IP "touch /var/tofu/stun/env"

  scp ops/shared/tofu-stun.service $IP:/tmp/tofu-stun.service
  ssh $IP "sudo mv /tmp/tofu-stun.service /etc/systemd/system"
  ssh $IP "sudo chown root:root /etc/systemd/system/tofu-stun.service"
  ssh $IP "sudo chmod 644 /etc/systemd/system/tofu-stun.service"
  ssh $IP "sudo systemctl daemon-reload"
  ssh $IP "sudo systemctl enable tofu-stun.service"
)
