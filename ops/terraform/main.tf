module "vpc" {
  source = "./vpc"
  prefix = local.prefix
}

module "service_account" {
  source = "./service_account"
}
