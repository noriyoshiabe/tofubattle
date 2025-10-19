data "google_project" "project" {}

resource "google_pubsub_topic" "analytics_log" {
  name = "${var.prefix}-analytics_log"
}

resource "google_pubsub_subscription" "analytics_log" {
  name  = "${var.prefix}-analytics_log"
  topic = google_pubsub_topic.analytics_log.name

  bigquery_config {
    table               = var.analytics_log_table
    use_table_schema    = true
    drop_unknown_fields = true
  }

  expiration_policy {
    ttl = ""
  }

  dead_letter_policy {
    dead_letter_topic     = google_pubsub_topic.analytics_log_dead_letter.id
    max_delivery_attempts = 5
  }
}

resource "google_pubsub_topic" "analytics_log_dead_letter" {
  name = "${var.prefix}-analytics_log_dead_letter"
}

resource "google_pubsub_subscription" "analytics_log_dead_letter" {
  name  = "${var.prefix}-analytics_log_dead_letter"
  topic = google_pubsub_topic.analytics_log_dead_letter.name

  expiration_policy {
    ttl = ""
  }
}

resource "google_pubsub_topic" "session_log" {
  name = "${var.prefix}-session_log"
}

resource "google_pubsub_subscription" "session_log" {
  name  = "${var.prefix}-session_log"
  topic = google_pubsub_topic.session_log.name

  bigquery_config {
    table               = var.session_log_table
    use_table_schema    = true
    drop_unknown_fields = true
  }

  expiration_policy {
    ttl = ""
  }

  dead_letter_policy {
    dead_letter_topic     = google_pubsub_topic.session_log_dead_letter.id
    max_delivery_attempts = 5
  }
}

resource "google_pubsub_topic" "session_log_dead_letter" {
  name = "${var.prefix}-session_log_dead_letter"
}

resource "google_pubsub_subscription" "session_log_dead_letter" {
  name  = "${var.prefix}-session_log_dead_letter"
  topic = google_pubsub_topic.session_log_dead_letter.name

  expiration_policy {
    ttl = ""
  }
}

resource "google_pubsub_topic_iam_member" "analytics_log" {
  topic  = google_pubsub_topic.analytics_log.name
  role   = "roles/pubsub.publisher"
  count  = length(local.members)
  member = element(local.members, count.index)
}


resource "google_pubsub_topic_iam_member" "session_log" {
  topic  = google_pubsub_topic.session_log.name
  role   = "roles/pubsub.publisher"
  count  = length(local.members)
  member = element(local.members, count.index)
}

locals {
  members = [
    "serviceAccount:${var.service_account.app.email}",
    "serviceAccount:${var.service_account.web.email}",
    "serviceAccount:${var.service_account.api.email}",
  ]
}

resource "google_project_iam_member" "pubsub_service_account_publisher" {
  project = data.google_project.project.project_id
  role    = "roles/pubsub.publisher"
  member  = "serviceAccount:service-${data.google_project.project.number}@gcp-sa-pubsub.iam.gserviceaccount.com"
}

resource "google_project_iam_member" "pubsub_service_account_subscriber" {
  project = data.google_project.project.project_id
  role    = "roles/pubsub.subscriber"
  member  = "serviceAccount:service-${data.google_project.project.number}@gcp-sa-pubsub.iam.gserviceaccount.com"
}
