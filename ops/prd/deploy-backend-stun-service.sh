#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../
  gsutil cp ops/shared/tofu-stun.service gs://$BUCKET/stun/tofu-stun.service
)
