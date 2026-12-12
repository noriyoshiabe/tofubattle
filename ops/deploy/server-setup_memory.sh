#!/usr/bin/env bash

set -e

# Trims the e2-micro, which has 1 GB of memory, down to what the app needs.
# Safe to run again.

(
  cd `dirname $0`/../../

  # A swap file, as a cushion for short spikes rather than as memory to run in:
  # with a low swappiness the kernel keeps the app in RAM and swaps only when
  # memory is nearly gone, where it would otherwise kill a process.
  ssh $IP "test -f /swapfile || (sudo fallocate -l 1G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile)"
  ssh $IP "grep -q '^/swapfile ' /proc/swaps || sudo swapon /swapfile"
  ssh $IP "grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab > /dev/null"
  ssh $IP "echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/90-tofu-swap.conf > /dev/null && sudo sysctl -q -p /etc/sysctl.d/90-tofu-swap.conf"

  # The journal is the only system log: rsyslog is stopped below. The app's
  # own logs go to Cloud Logging, so a few weeks here are enough.
  ssh $IP "sudo mkdir -p /etc/systemd/journald.conf.d"
  ssh $IP "printf '[Journal]\nSystemMaxUse=200M\nForwardToSyslog=no\n' | sudo tee /etc/systemd/journald.conf.d/90-tofu.conf > /dev/null"
  ssh $IP "sudo systemctl restart systemd-journald && sudo journalctl --vacuum-size=200M -q"
  ssh $IP "sudo systemctl mask --now rsyslog.service syslog.socket"

  # Nothing here sends mail. exim4 came with the image only to deliver cron
  # output to a local mailbox that nobody reads, and bsd-mailx needs an MTA.
  ssh $IP "sudo DEBIAN_FRONTEND=noninteractive apt-get purge -y exim4-base exim4-config exim4-daemon-light bsd-mailx"
  ssh $IP "sudo rm -f /var/mail/mail /var/mail/root"

  # Linux 6.1 gathers enough entropy by itself.
  ssh $IP "sudo DEBIAN_FRONTEND=noninteractive apt-get purge -y haveged"

  # The OS Config agent serves VM Manager (OS inventory, patching, OS
  # policies), which this project does not use.
  ssh $IP "sudo systemctl mask --now google-osconfig-agent.service"
)
