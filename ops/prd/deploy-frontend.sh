#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  yarn build --mode $MODE

  gsutil -m rsync -r -x "^index.html$|^ads.txt$|\.DS_Store" -d dist/ gs://$BUCKET
  gsutil -h "Cache-Control: public, max-age=10" cp dist/index.html gs://$BUCKET/index.html
  gsutil -h "Cache-Control: public, max-age=10" cp dist/ads.txt gs://$BUCKET/ads.txt
)
