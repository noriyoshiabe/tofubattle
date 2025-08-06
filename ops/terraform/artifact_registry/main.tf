resource "google_artifact_registry_repository" "repository" {
  repository_id = var.repository_id
  format        = "DOCKER"
}

resource "google_artifact_registry_repository_iam_member" "web" {
  repository = google_artifact_registry_repository.repository.id
  role       = "roles/artifactregistry.reader"
  member     = "serviceAccount:${var.service_account.email}"
}
