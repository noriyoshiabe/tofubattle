#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  yarn build
  rsync -av --delete dist/ $IP:/var/tofu/public
)
