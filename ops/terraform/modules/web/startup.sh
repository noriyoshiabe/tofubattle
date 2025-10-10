#!/bin/bash

if [ $(hostname) = "{HOSTNAME01}" ]; then
  apt install redis-server -y
  sed -i 's/^bind 127.0.0.1.*$/bind 0.0.0.0/' /etc/redis/redis.conf
  sed -i 's/protected-mode yes/protected-mode no/' /etc/redis/redis.conf
  systemctl restart redis

  mkdir -p /var/tofu/stun

  gsutil cp gs://{BUCKET}/stun/server /var/tofu/stun/server
  chmod a+x /var/tofu/stun/server
  touch /var/tofu/stun/env

  gsutil cp gs://{BUCKET}/stun/tofu-stun.service /etc/systemd/system/tofu-stun.service
  systemctl daemon-reload
  systemctl enable tofu-stun.service
  systemctl restart tofu-stun.service
fi

mkdir -p /var/tofu/app

gsutil cp gs://{BUCKET}/app/server /var/tofu/app/server
gsutil cp gs://{BUCKET}/app/env /var/tofu/app/env
chmod a+x /var/tofu/app/server

gsutil cp gs://{BUCKET}/app/tofu-app.service /etc/systemd/system/tofu-app.service
systemctl daemon-reload
systemctl enable tofu-app.service
systemctl restart tofu-app.service

gsutil cp gs://{BUCKET}/shared/metrics.sh /opt/metrics.sh
gsutil cp gs://{BUCKET}/shared/metrics.cron /etc/cron.d/metrics
chmod a+x /opt/metrics.sh
systemctl restart cron
