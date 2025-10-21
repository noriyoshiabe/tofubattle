#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  ssh $IP "sudo mkdir -p /var/tofu/letsencrypt && sudo chown $USER:$USER /var/tofu/letsencrypt"

  ssh $IP "sudo apt install certbot -y"

  if [ "$CREATE_CERT" = "1" ]; then
    ssh $IP "sudo certbot certonly --webroot -w /var/tofu/letsencrypt --agree-tos -m $MAIL -d $DOMAIN -n"
  fi
)
