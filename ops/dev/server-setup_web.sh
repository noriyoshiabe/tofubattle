#!/usr/bin/env bash

set -e

(
  cd `dirname $0`/../../

  ssh $IP "sudo apt install rsync -y"
  ssh $IP "sudo mkdir -p /var/tofu && sudo chown $USER:$USER /var/tofu"
  ssh $IP "sudo mkdir -p /var/tofu/public && sudo chown $USER:$USER /var/tofu/public"

  ssh $IP "sudo apt install nginx -y"
  ssh $IP "sudo rm -f /etc/nginx/sites-enabled/default"

  scp ops/dev/nginx.http.conf $IP:/tmp/nginx.http.conf
  ssh $IP "sudo mv /tmp/nginx.http.conf /etc/nginx/conf.d/default.conf"
  ssh $IP "sudo sed -i 's/{DOMAIN}/$DOMAIN/' /etc/nginx/conf.d/default.conf"

  ssh $IP "sudo systemctl enable nginx"
  ssh $IP "sudo systemctl start nginx"

  if [ "$WITH_HTTPS" = "1" ]; then
    if [ "$CREATE_CERT" = "1" ]; then
      ssh $IP "sudo mkdir -p /var/tofu/letsencrypt && sudo chown $USER:$USER /var/tofu/letsencrypt"
      ssh $IP "sudo apt install certbot -y"
      ssh $IP "sudo certbot certonly --webroot -w /var/tofu/letsencrypt --agree-tos -m $MAIL -d $DOMAIN -n"
    fi

    scp ops/dev/nginx.https.conf $IP:/tmp/nginx.https.conf
    ssh $IP "sudo mv /tmp/nginx.https.conf /etc/nginx/conf.d/default.conf"
    ssh $IP "sudo sed -i 's/{DOMAIN}/$DOMAIN/' /etc/nginx/conf.d/default.conf"
  fi

  ssh $IP "sudo systemctl restart nginx"
)
