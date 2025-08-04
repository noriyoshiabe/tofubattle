variable "env" {}
variable "project" {}
variable "region" {}
variable "zone" {}
variable "redis_machine_type" {}

locals {
  prefix = "tofu-${var.env}"
}
