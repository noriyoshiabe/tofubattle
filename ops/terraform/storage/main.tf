resource "google_storage_bucket" "frontend" {
  name     = "${var.project}_${var.prefix}-frontend"
  location = var.location

  website {
    main_page_suffix = "index.html"
    not_found_page   = "index.html"
  }
}

resource "google_storage_bucket_iam_member" "public_access_member" {
  bucket = google_storage_bucket.frontend.name
  role   = "roles/storage.objectViewer"
  member = "allUsers"
}

resource "google_storage_bucket" "deploy" {
  name     = "${var.project}_${var.prefix}-deploy"
  location = var.location
}


resource "google_storage_bucket_iam_member" "deploy_access" {
  bucket = google_storage_bucket.deploy.name
  role   = "roles/storage.objectViewer"
  member = "serviceAccount:${var.service_account.email}"
}

