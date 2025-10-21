#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  ssh $IP "sudo mkdir -p /var/tofu/letsencrypt && sudo chown $USER:$USER /var/tofu/letsencrypt"

  ssh $IP "sudo apt install certbot -y"

  if [ "$CREATE_CERT" = "1" ]; then
    ssh $IP "sudo certbot certonly --webroot -w /var/tofu/letsencrypt --agree-tos -m $MAIL -d $DOMAIN -n"
  fi

  scp ops/deploy/restart.sh $IP:/tmp/restart.sh
  ssh $IP "sudo mv /tmp/restart.sh /etc/letsencrypt/renewal-hooks/deploy/restart.sh"
  ssh $IP "sudo chown root:root /etc/letsencrypt/renewal-hooks/deploy/restart.sh"
  ssh $IP "sudo chmod a+x /etc/letsencrypt/renewal-hooks/deploy/restart.sh"
)
