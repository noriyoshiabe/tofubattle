module "vpc" {
  source = "./vpc"

  prefix = local.prefix
  region = var.region
}

module "service_account" {
  source = "./service_account"
}

module "redis" {
  source = "./redis"

  prefix             = local.prefix
  subnet             = module.vpc.subnet
  service_account    = module.service_account.redis
  redis_machine_type = var.redis_machine_type
}

module "storage" {
  source = "./storage"

  prefix   = local.prefix
  project  = var.project
  location = var.storage_location
}

module "artifact_registry" {
  source = "./artifact_registry"

  repository_id   = local.prefix
  service_account = module.service_account.web
}
