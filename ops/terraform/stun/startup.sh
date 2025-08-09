#!/bin/bash

mkdir -p /var/tofu/stun

gsutil cp gs://{BUCKET}/stun/server /var/tofu/stun/server

chmod a+x /var/tofu/stun/server
touch /var/tofu/stun/env

tee /etc/systemd/system/tofu-stun.service > /dev/null << EOF
[Unit]
Description=Tofu stun server daemon
After=network.target

[Service]
EnvironmentFile=/var/tofu/stun/env
WorkingDirectory=/var/tofu/stun
ExecStart=/var/tofu/stun/server
Restart=always
EOF

systemctl daemon-reload
systemctl enable tofu-stun.service
systemctl restart tofu-stun.service


gsutil cp gs://{BUCKET}/shared/metrics.sh /opt/metrics.sh
gsutil cp gs://{BUCKET}/shared/metrics.cron /etc/cron.d/metrics
chmod a+x /opt/metrics.sh

systemctl restart cron
