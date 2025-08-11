#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../
  gsutil cp srv/.env.$ENV gs://$BUCKET/app/env
)
