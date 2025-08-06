#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../srv

  IMAGE=$REGION-docker.pkg.dev/$PROJECT_ID/tofu-$ENV/web:`git rev-parse --short HEAD`

  docker build -t $IMAGE .
  docker push $IMAGE
)
