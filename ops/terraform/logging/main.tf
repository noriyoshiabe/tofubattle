resource "google_logging_project_exclusion" "load_blancer" {
  name   = "${var.prefix}-load_blancer"
  filter = "resource.type = \"http_load_balancer\" AND severity <= \"WARNING\""
}
