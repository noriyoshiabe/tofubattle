#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  ssh $IP "sudo apt install nginx -y"
  ssh $IP "sudo rm -f /etc/nginx/sites-enabled/default"

  ssh $IP "sudo systemctl enable nginx"

  if [ "$CREATE_CERT" = "1" ]; then
    scp ops/deploy/nginx.http.conf $IP:/tmp/nginx.http.conf
    ssh $IP "sudo mv /tmp/nginx.http.conf /etc/nginx/conf.d/default.conf"
    ssh $IP "sudo sed -i 's/{DOMAIN}/$DOMAIN/' /etc/nginx/conf.d/default.conf"
    ssh $IP "sudo systemctl restart nginx"

    ssh $IP "sudo mkdir -p /var/tofu/letsencrypt && sudo chown $USER:$USER /var/tofu/letsencrypt"
    ssh $IP "sudo apt install certbot -y"
    ssh $IP "sudo certbot certonly --webroot -w /var/tofu/letsencrypt --agree-tos -m $MAIL -d $DOMAIN -n"
  fi

  scp ops/deploy/nginx.https.conf $IP:/tmp/nginx.https.conf
  ssh $IP "sudo mv /tmp/nginx.https.conf /etc/nginx/conf.d/default.conf"
  ssh $IP "sudo sed -i 's/{DOMAIN}/$DOMAIN/' /etc/nginx/conf.d/default.conf"
  ssh $IP "sudo systemctl restart nginx"
)
