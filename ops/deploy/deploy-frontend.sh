#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  yarn build --mode $MODE

  aws s3 sync --delete dist/ s3://$BUCKET --exclude ".*"
  aws cloudfront create-invalidation --distribution-id $DISTRIBUTION_ID --paths "/*"
)
