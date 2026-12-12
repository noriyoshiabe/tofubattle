#!/usr/bin/env bash

set -e

# Builds the release in Docker and replaces /var/tofu/app/release with it. The
# release it replaces is kept as release.prev.

(
  cd `dirname $0`/../../

  rm -rf srv-ex/_release
  docker build --platform linux/amd64 -f srv-ex/Dockerfile --output type=local,dest=srv-ex/_release .

  scp srv-ex/_release/tofu-*.tar.gz $IP:/tmp/tofu.tar.gz
  ssh $IP "rm -rf /var/tofu/app/release.new && mkdir /var/tofu/app/release.new && tar -xzf /tmp/tofu.tar.gz -C /var/tofu/app/release.new && rm /tmp/tofu.tar.gz"
  ssh $IP "cd /var/tofu/app && rm -rf release.prev && if [ -d release ]; then mv release release.prev; fi && mv release.new release"

  ssh $IP "sudo systemctl restart tofu-app.service"
)
