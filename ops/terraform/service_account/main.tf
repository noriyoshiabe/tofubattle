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
  role    = "roles/logging.logWriter"
  member  = "serviceAccount:${google_service_account.app.email}"
}
