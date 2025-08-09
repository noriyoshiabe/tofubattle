resource "google_storage_bucket" "frontend" {
  name     = "${var.project}_${var.prefix}-frontend"
  location = var.location

  website {
    main_page_suffix = "index.html"
    not_found_page   = "index.html"
  }

  uniform_bucket_level_access = true
}

resource "google_storage_bucket_iam_member" "public_access_member" {
  bucket = google_storage_bucket.frontend.name
  role   = "roles/storage.objectViewer"
  member = "allUsers"
}

resource "google_storage_bucket" "deploy" {
  name     = "${var.project}_${var.prefix}-deploy"
  location = var.location

  uniform_bucket_level_access = true
}


resource "google_storage_bucket_iam_member" "deploy_access" {
  bucket = google_storage_bucket.deploy.name
  role   = "roles/storage.objectViewer"
  count  = length(local.members)
  member = element(local.members, count.index)
}

locals {
  members = [
    "serviceAccount:${var.service_account.app.email}",
    "serviceAccount:${var.service_account.redis.email}",
    "serviceAccount:${var.service_account.stun.email}",
  ]
}
