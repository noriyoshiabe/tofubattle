module "vpc" {
  source = "./vpc"

  prefix = local.prefix
  region = var.region
}

module "ip" {
  source = "./ip"

  prefix = local.prefix
  region = var.region
}

module "lb" {
  source = "./lb"

  prefix         = local.prefix
  address        = module.ip.address
  domain         = var.domain
  instance_group = module.app.instance_group
  bucket         = module.storage.frontend
}

module "app" {
  source = "./app"

  prefix          = local.prefix
  subnet          = module.vpc.subnet
  service_account = module.service_account
  machine_type    = var.app_machine_type
  bucket          = module.storage.deploy
  min_replicas    = var.app_min_replicas
  max_replicas    = var.app_max_replicas
  metric          = module.monitoring.metric
}

module "redis" {
  source = "./redis"

  prefix          = local.prefix
  subnet          = module.vpc.subnet
  service_account = module.service_account
  machine_type    = var.redis_machine_type
  bucket          = module.storage.deploy
}

module "stun" {
  source = "./stun"

  prefix          = local.prefix
  subnet          = module.vpc.subnet
  service_account = module.service_account
  machine_type    = var.stun_machine_type
  bucket          = module.storage.deploy
  address         = module.ip.address
}

module "storage" {
  source = "./storage"

  prefix          = local.prefix
  project         = var.project
  location        = var.storage_location
  service_account = module.service_account
}

module "bigquery" {
  source = "./bigquery"

  env      = var.env
  location = var.bigquery_location
}

module "pubsub" {
  source = "./pubsub"

  prefix            = local.prefix
  session_log_table = module.bigquery.session_log_table
  service_account   = module.service_account
}

module "service_account" {
  source = "./service_account"
}

module "monitoring" {
  source = "./monitoring"

  email = var.notification_email
}

module "logging" {
  source = "./logging"

  prefix = local.prefix
}
