#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  ssh $IP "sudo mkdir -p /var/tofu/letsencrypt && sudo chown $USER:$USER /var/tofu/letsencrypt"

  ssh $IP "sudo apt install certbot -y"

  # One certificate covers the API's DOMAIN and TURN_DOMAIN, the TURN_HOST
  # that TURN over TLS shares port 443 with the API under. --expand adds
  # TURN_DOMAIN to a certificate made for DOMAIN alone.
  if [ "$CREATE_CERT" = "1" ]; then
    ssh $IP "sudo certbot certonly --webroot -w /var/tofu/letsencrypt --agree-tos -m $MAIL -d $DOMAIN -d $TURN_DOMAIN --expand -n"
  fi

  scp ops/deploy/install-cert.sh $IP:/tmp/install-cert.sh
  ssh $IP "sudo mv /tmp/install-cert.sh /etc/letsencrypt/renewal-hooks/deploy/install-cert.sh"
  ssh $IP "sudo chown root:root /etc/letsencrypt/renewal-hooks/deploy/install-cert.sh"
  ssh $IP "sudo chmod a+x /etc/letsencrypt/renewal-hooks/deploy/install-cert.sh"
  ssh $IP "sudo rm -f /etc/letsencrypt/renewal-hooks/deploy/restart.sh"
)
