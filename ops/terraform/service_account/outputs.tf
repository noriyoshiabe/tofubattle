output "service_account_email" {
  value = {
    web   = google_service_account.web.email
    redis = google_service_account.redis.email
  }
}
