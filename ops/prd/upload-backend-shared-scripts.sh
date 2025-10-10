#!/usr/bin/env bash

set -e

(
  cd `dirname $0`

  gsutil cp metrics.sh gs://$BUCKET/shared/metrics.sh
  gsutil cp metrics.cron gs://$BUCKET/shared/metrics.cron
)
