output "backend" {
  value = google_service_account.backend
}

output "redis" {
  value = google_service_account.redis
}
