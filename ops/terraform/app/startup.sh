#!/bin/bash

mkdir -p /var/tofu/app

gsutil cp gs://{BUCKET}/app/server /var/tofu/app/server
gsutil cp gs://{BUCKET}/app/env /var/tofu/app/env

chmod a+x /var/tofu/app/server

tee /etc/systemd/system/tofu-app.service > /dev/null << EOF
[Unit]
Description=Tofu application server daemon
After=network.target

[Service]
EnvironmentFile=/var/tofu/app/env
WorkingDirectory=/var/tofu/app
ExecStart=/var/tofu/app/server
Restart=always
EOF

systemctl daemon-reload
systemctl enable tofu-app.service
systemctl restart tofu-app.service


gsutil cp gs://{BUCKET}/shared/metrics.sh /opt/metrics.sh
gsutil cp gs://{BUCKET}/shared/metrics.cron /etc/cron.d/metrics
chmod a+x /opt/metrics.sh

systemctl restart cron
