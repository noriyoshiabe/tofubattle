module "vpc" {
  source = "./modules/vpc"

  prefix = local.prefix
  region = var.region
}

module "api" {
  source = "./modules/api"

  prefix          = local.prefix
  subnet          = module.vpc.subnet
  service_account = module.service_account
  machine_type    = var.machine_type
  sshkey          = var.sshkey
}

module "bigquery" {
  source = "./modules/bigquery"

  env      = var.env
  location = var.bigquery_location
}

module "pubsub" {
  source = "./modules/pubsub"

  prefix              = local.prefix
  analytics_log_table = module.bigquery.analytics_log_table
  session_log_table   = module.bigquery.session_log_table
  service_account     = module.service_account
}

module "service_account" {
  source = "./modules/service_account"
}

module "monitoring" {
  source = "./modules/monitoring"

  email = var.notification_email
}

module "s3" {
  source = "./modules/s3"

  bucket_name             = var.s3_bucket_name
  cloudfront_distribution = module.cloud_front.distribution
}

module "cloud_front" {
  source = "./modules/cloud_front"

  domain    = var.domain
  s3_bucket = module.s3.frontend
}
