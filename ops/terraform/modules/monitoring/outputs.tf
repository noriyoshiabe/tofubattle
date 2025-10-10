output "metric" {
  value = {
    custom_memory = google_monitoring_metric_descriptor.custom_memory
  }
}
