resource "google_service_account" "app" {
  account_id = "tofu-app"
}

resource "google_service_account" "redis" {
  account_id = "tofu-redis"
}

resource "google_service_account" "stun" {
  account_id = "tofu-stun"
}

resource "google_project_iam_member" "app" {
  project = google_service_account.app.project
  count   = length(local.common_roles)
  role    = element(local.common_roles, count.index)
  member  = "serviceAccount:${google_service_account.app.email}"
}

resource "google_project_iam_member" "redis" {
  project = google_service_account.redis.project
  count   = length(local.common_roles)
  role    = element(local.common_roles, count.index)
  member  = "serviceAccount:${google_service_account.redis.email}"
}

resource "google_project_iam_member" "stun" {
  project = google_service_account.stun.project
  count   = length(local.common_roles)
  role    = element(local.common_roles, count.index)
  member  = "serviceAccount:${google_service_account.stun.email}"
}

locals {
  common_roles = [
    "roles/logging.logWriter",
    "roles/monitoring.metricWriter",
  ]
}
