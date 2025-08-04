data "google_project" "project" {}

resource "google_bigquery_dataset" "dataset" {
  dataset_id = "tofu_${var.env}"
  location   = var.location
}

resource "google_bigquery_table" "access_log" {
  dataset_id = google_bigquery_dataset.dataset.dataset_id
  table_id   = "access_log"
  schema     = file("${path.module}/schemas/access_log.json")

  time_partitioning {
    type          = "HOUR"
    field         = "timestamp"
    expiration_ms = 90 * 24 * 60 * 60 * 1000
  }

  require_partition_filter = true
}

resource "google_bigquery_table" "session_log" {
  dataset_id = google_bigquery_dataset.dataset.dataset_id
  table_id   = "session_log"
  schema     = file("${path.module}/schemas/session_log.json")

  time_partitioning {
    type          = "HOUR"
    field         = "timestamp"
    expiration_ms = 90 * 24 * 60 * 60 * 1000
  }

  require_partition_filter = true
}

resource "google_bigquery_dataset_iam_member" "pubsub_data_editor" {
  dataset_id = google_bigquery_dataset.dataset.dataset_id
  role       = "roles/bigquery.dataEditor"
  member     = "serviceAccount:service-${data.google_project.project.number}@gcp-sa-pubsub.iam.gserviceaccount.com"
}
