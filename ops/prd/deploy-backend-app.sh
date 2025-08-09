#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  (cd srv/ && GOOS=linux GOARCH=386 go build -o server)

  gsutil cp srv/server gs://$BUCKET/app/server
  gsutil cp srv/.env.$ENV gs://$BUCKET/app/env
)
