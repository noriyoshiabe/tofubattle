data "google_project" "project" {}

resource "google_service_account" "api" {
  account_id = "tofu-api"
}

resource "google_project_iam_member" "log_writer" {
  project = data.google_project.project.project_id
  role    = "roles/logging.logWriter"
  member  = each.key

  for_each = toset([
    "serviceAccount:${google_service_account.api.email}",
  ])
}

resource "google_project_iam_member" "metric_writer" {
  project = data.google_project.project.project_id
  role    = "roles/monitoring.metricWriter"
  member  = each.key

  for_each = toset([
    "serviceAccount:${google_service_account.api.email}",
  ])
}
