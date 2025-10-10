variable "env" {}
variable "project" {}
variable "region" {}
variable "zone" {}
variable "domain" {}
variable "app_machine_type" {}
variable "app_min_replicas" {}
variable "app_max_replicas" {}
variable "redis_machine_type" {}
variable "stun_machine_type" {}
variable "web_machine_type" {}
variable "storage_location" {}
variable "bigquery_location" {}
variable "notification_email" {}
variable "sshkey" {}

locals {
  prefix = "tofu-${var.env}"
}
