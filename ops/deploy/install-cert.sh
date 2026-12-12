#!/bin/bash

# The certbot deploy hook. The app runs as the tofu user, which cannot read
# /etc/letsencrypt, so the certificate is copied to where it can before the
# restart. certbot sets RENEWED_LINEAGE, e.g. /etc/letsencrypt/live/<domain>.
# For the first copy, run this by hand with RENEWED_LINEAGE set.

set -e

install -m 640 -o root -g tofu "$RENEWED_LINEAGE/fullchain.pem" /var/tofu/app/tls/fullchain.pem
install -m 640 -o root -g tofu "$RENEWED_LINEAGE/privkey.pem" /var/tofu/app/tls/privkey.pem

systemctl restart tofu-app.service
