data "google_project" "project" {}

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
  project = data.google_project.project.project_id
  role    = "roles/logging.logWriter"
  member  = "serviceAccount:${google_service_account.app.email}"
}

resource "google_project_iam_member" "metric_writer" {
  project = data.google_project.project.project_id
  role    = "roles/monitoring.metricWriter"
  member  = each.key

  for_each = toset([
    "serviceAccount:${google_service_account.app.email}",
    "serviceAccount:${google_service_account.redis.email}",
    "serviceAccount:${google_service_account.stun.email}",
  ])
}

