#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  yarn build --mode devserver
  rsync -av --delete dist/ $IP:/var/tofu/public
)
