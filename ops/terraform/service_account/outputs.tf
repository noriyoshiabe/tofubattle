output "app" {
  value = google_service_account.app
}

output "redis" {
  value = google_service_account.redis
}

output "stun" {
  value = google_service_account.stun
}
