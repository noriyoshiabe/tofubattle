resource "google_service_account" "web" {
  account_id = "tofu-web"
}

resource "google_service_account" "redis" {
  account_id = "tofu-redis"
}

resource "google_project_iam_member" "web" {
  project = google_service_account.web.project
  count   = length(local.web_roles)
  role    = element(local.web_roles, count.index)
  member  = "serviceAccount:${google_service_account.web.email}"
}

locals {
  web_roles = [
    "roles/logging.logWriter",
    "roles/monitoring.metricWriter",
  ]
}
