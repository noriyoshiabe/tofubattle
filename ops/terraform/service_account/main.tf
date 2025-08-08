resource "google_service_account" "backend" {
  account_id = "tofu-backend"
}

resource "google_service_account" "redis" {
  account_id = "tofu-redis"
}

resource "google_project_iam_member" "backend" {
  project = google_service_account.backend.project
  count   = length(local.web_roles)
  role    = element(local.web_roles, count.index)
  member  = "serviceAccount:${google_service_account.backend.email}"
}

locals {
  web_roles = [
    "roles/logging.logWriter",
    "roles/monitoring.metricWriter",
  ]
}

resource "google_project_iam_member" "redis" {
  project = google_service_account.redis.project
  count   = length(local.redis_roles)
  role    = element(local.redis_roles, count.index)
  member  = "serviceAccount:${google_service_account.redis.email}"
}

locals {
  redis_roles = [
    "roles/logging.logWriter",
    "roles/monitoring.metricWriter",
  ]
}
