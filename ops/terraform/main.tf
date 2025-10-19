module "vpc" {
  source = "./modules/vpc"

  prefix = local.prefix
  region = var.region
}

module "lb" {
  source = "./modules/lb"

  prefix = local.prefix
  domain = var.domain
  bucket = module.storage.frontend

  instance_groups = [
    #module.app.instance_group,
    module.web.instance_group,
  ]
}

#module "app" {
#  source = "./modules/app"
#
#  prefix          = local.prefix
#  subnet          = module.vpc.subnet
#  service_account = module.service_account
#  machine_type    = var.app_machine_type
#  bucket          = module.storage.deploy
#  min_replicas    = var.app_min_replicas
#  max_replicas    = var.app_max_replicas
#  metric          = module.monitoring.metric
#}
#
#module "redis" {
#  source = "./modules/redis"
#
#  prefix          = local.prefix
#  subnet          = module.vpc.subnet
#  service_account = module.service_account
#  machine_type    = var.redis_machine_type
#  bucket          = module.storage.deploy
#}
#
#module "stun" {
#  source = "./modules/stun"
#
#  prefix          = local.prefix
#  subnet          = module.vpc.subnet
#  service_account = module.service_account
#  machine_type    = var.stun_machine_type
#  bucket          = module.storage.deploy
#}

module "web" {
  source = "./modules/web"

  prefix          = local.prefix
  subnet          = module.vpc.subnet
  service_account = module.service_account
  machine_type    = var.web_machine_type
  bucket          = module.storage.deploy
  sshkey          = var.sshkey
}

module "api" {
  source = "./modules/api"

  prefix          = local.prefix
  subnet          = module.vpc.subnet
  service_account = module.service_account
  machine_type    = var.web_machine_type
  sshkey          = var.sshkey
}

module "storage" {
  source = "./modules/storage"

  prefix          = local.prefix
  project         = var.project
  location        = var.storage_location
  service_account = module.service_account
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

module "logging" {
  source = "./modules/logging"

  prefix = local.prefix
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
