output "analytics_log_table" {
  value = "${data.google_project.project.project_id}.${google_bigquery_dataset.dataset.dataset_id}.${google_bigquery_table.analytics_log.table_id}"
}
output "session_log_table" {
  value = "${data.google_project.project.project_id}.${google_bigquery_dataset.dataset.dataset_id}.${google_bigquery_table.session_log.table_id}"
}
