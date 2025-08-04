resource "google_service_account" "web" {
  account_id = "tofu-web"
}

resource "google_service_account" "redis" {
  account_id = "tofu-redis"
}
