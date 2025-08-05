#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../srv

  docker build -t $REGION-docker.pkg.dev/$PROJECT_ID/tofu-$ENV/web:`git rev-parse --short HEAD` .
)
