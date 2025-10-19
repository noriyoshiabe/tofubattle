output "app" {
  value = google_service_account.app
}

output "api" {
  value = google_service_account.api
}

output "redis" {
  value = google_service_account.redis
}

output "stun" {
  value = google_service_account.stun
}

output "web" {
  value = google_service_account.web
}
