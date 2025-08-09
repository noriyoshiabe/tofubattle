#!/bin/bash

mkdir -p /var/tofu/stun
touch /var/tofu/stun/env

gsutil cp gs://{BUCKET}/stun/server /var/tofu/stun/server
chmod a+x /var/tofu/stun/server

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
