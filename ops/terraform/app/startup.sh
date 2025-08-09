#!/bin/bash

mkdir -p /var/tofu/app
touch /var/tofu/app/env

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


curl -sSO https://dl.google.com/cloudagents/add-google-cloud-ops-agent-repo.sh
bash add-google-cloud-ops-agent-repo.sh --also-install

tee /etc/google-cloud-ops-agent/config.yaml > /dev/null << EOF
logging:
  receivers: {}
  processors: {}
  service:
    pipelines:
      default_pipeline:
        receivers: []
EOF

systemctl restart google-cloud-ops-agent
