#!/usr/bin/env bash

set -e

# The deploying user owns the release and the env file. The app runs as the
# tofu user, which can write only to data/ and read the certificate in tls/.

(
  cd `dirname $0`/../../

  ssh $IP "id tofu > /dev/null 2>&1 || sudo useradd --system --home-dir /var/tofu/app/data --no-create-home --shell /usr/sbin/nologin tofu"

  ssh $IP "sudo mkdir -p /var/tofu/app && sudo chown $USER:$USER /var/tofu/app"
  ssh $IP "sudo install -d -o tofu -g tofu -m 750 /var/tofu/app/data"
  ssh $IP "sudo install -d -o root -g tofu -m 750 /var/tofu/app/tls"
  ssh $IP "touch /var/tofu/app/env && chmod 600 /var/tofu/app/env"

  scp ops/deploy/tofu-app.service $IP:/tmp/tofu-app.service
  ssh $IP "sudo mv /tmp/tofu-app.service /etc/systemd/system"
  ssh $IP "sudo chown root:root /etc/systemd/system/tofu-app.service"
  ssh $IP "sudo chmod 644 /etc/systemd/system/tofu-app.service"
  ssh $IP "sudo systemctl daemon-reload"
  ssh $IP "sudo systemctl enable tofu-app.service"
)
