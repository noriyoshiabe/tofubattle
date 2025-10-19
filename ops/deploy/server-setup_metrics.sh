#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  scp ops/deploy/metrics.sh $IP:/tmp/metrics.sh
  ssh $IP "sudo mv /tmp/metrics.sh /opt/metrics.sh"
  ssh $IP "sudo chown root:root /opt/metrics.sh"
  ssh $IP "sudo chmod a+x /opt/metrics.sh"

  scp ops/deploy/metrics.cron $IP:/tmp/metrics.cron
  ssh $IP "sudo mv /tmp/metrics.cron /etc/cron.d/metrics"
  ssh $IP "sudo chown root:root /etc/cron.d/metrics"

  ssh $IP "sudo systemctl restart cron"
)
