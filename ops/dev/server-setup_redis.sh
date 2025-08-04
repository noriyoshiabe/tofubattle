#!/usr/bin/env bash

set -e

ssh $IP "sudo apt install redis-server -y"
