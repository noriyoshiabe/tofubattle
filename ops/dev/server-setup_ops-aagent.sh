#!/usr/bin/env bash

set -e

(
  cd `dirname $0`

  scp ops-agent.yaml $IP:/tmp/ops-agent.yaml
  ssh $IP "sudo mv /tmp/ops-agent.yaml /etc/google-cloud-ops-agent/config.yaml"
  ssh $IP "sudo systemctl restart google-cloud-ops-agent"
)
