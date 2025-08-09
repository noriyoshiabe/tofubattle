variable "env" {}
variable "project" {}
variable "region" {}
variable "zone" {}
variable "redis_machine_type" {}
variable "stun_machine_type" {}
variable "storage_location" {}
variable "bigquery_location" {}

locals {
  prefix = "tofu-${var.env}"
}
