variable "env" {}
variable "project" {}
variable "region" {}
variable "zone" {}
variable "domain" {}
variable "machine_type" {}
variable "bigquery_location" {}
variable "notification_email" {}
variable "sshkey" {}
variable "aws_region" {}
variable "s3_bucket_name" {}

locals {
  prefix = "tofu-${var.env}"
}
