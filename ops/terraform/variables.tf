variable "env" {}
variable "project" {}
variable "region" {}
variable "zone" {}

locals {
  prefix = "tofu-${var.env}"
}
