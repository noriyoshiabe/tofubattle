variable "env" {}
variable "project" {}
variable "region" {}
variable "zone" {}
variable "redis_machine_type" {}
variable "storage_location" {}

locals {
  prefix = "tofu-${var.env}"
}
