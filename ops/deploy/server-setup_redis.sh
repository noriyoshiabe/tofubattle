#!/usr/bin/env bash

set -e

ssh $IP "sudo apt install redis-server -y"
ssh $IP "sudo sed -i 's/^bind 127.0.0.1.*$/bind 0.0.0.0/' /etc/redis/redis.conf"
ssh $IP "sudo sed -i 's/protected-mode yes/protected-mode no/' /etc/redis/redis.conf"
ssh $IP "sudo systemctl restart redis"
