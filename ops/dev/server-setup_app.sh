#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  ssh $IP "sudo mkdir -p /var/tofu/app && sudo chown $USER:$USER /var/tofu/app"
  ssh $IP "touch /var/tofu/app/env"

  scp ops/shared/tofu-app.service $IP:/tmp/tofu-app.service
  ssh $IP "sudo mv /tmp/tofu-app.service /etc/systemd/system"
  ssh $IP "sudo chown root:root /etc/systemd/system/tofu-app.service"
  ssh $IP "sudo chmod 644 /etc/systemd/system/tofu-app.service"
  ssh $IP "sudo systemctl daemon-reload"
  ssh $IP "sudo systemctl enable tofu-app.service"
)
