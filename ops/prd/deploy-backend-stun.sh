#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  (cd srv/stun/ && GOOS=linux GOARCH=386 go build -o server)

  gsutil cp srv/stun/server gs://$BUCKET/stun/server
)
