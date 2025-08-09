#!/bin/bash

apt install redis-server -y

sed -i 's/^bind 127.0.0.1.*$/bind 0.0.0.0/' /etc/redis/redis.conf
sed -i 's/protected-mode yes/protected-mode no/' /etc/redis/redis.conf

systemctl restart redis


gsutil cp gs://{BUCKET}/shared/metrics.sh /opt/metrics.sh
gsutil cp gs://{BUCKET}/shared/metrics.cron /etc/cron.d/metrics
chmod a+x /opt/metrics.sh

systemctl restart cron
