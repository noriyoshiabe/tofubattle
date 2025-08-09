#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  yarn build --mode development
  rsync -av --delete dist/ $IP:/var/tofu/public
)
