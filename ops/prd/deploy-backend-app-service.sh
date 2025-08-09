#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../
  gsutil cp ops/shared/tofu-app.service gs://$BUCKET/app/tofu-app.service
)
