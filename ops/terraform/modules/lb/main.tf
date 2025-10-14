resource "google_compute_global_address" "lb_web" {
  name = "${var.prefix}-lb-web"
}

resource "google_compute_global_forwarding_rule" "web" {
  name                  = "${var.prefix}-web"
  target                = google_compute_target_https_proxy.web.id
  load_balancing_scheme = "EXTERNAL_MANAGED"
  port_range            = "443"
  ip_address            = google_compute_global_address.lb_web.address
}

resource "google_compute_target_https_proxy" "web" {
  name = "${var.prefix}-web"

  ssl_certificates = [google_compute_managed_ssl_certificate.web.id]
  url_map          = google_compute_url_map.web.id
}

resource "google_compute_managed_ssl_certificate" "web" {
  name = "${var.prefix}-web"

  managed {
    domains = [var.domain]
  }
}

resource "google_compute_url_map" "web" {
  name = "${var.prefix}-web"

  default_service = google_compute_backend_bucket.frontend.id

  host_rule {
    hosts        = [var.domain]
    path_matcher = "web"
  }

  path_matcher {
    name            = "web"
    default_service = google_compute_backend_bucket.frontend.id

    path_rule {
      paths = [
        "/api/*",
        "/admin/*",
        "/ws",
      ]

      service = google_compute_backend_service.web_app.id
    }

    path_rule {
      paths = [
        "/*",
      ]

      service = google_compute_backend_bucket.frontend.id

      custom_error_response_policy {
        error_response_rule {
          match_response_codes   = ["404"]
          path                   = "/index.html"
          override_response_code = 200
        }
        error_service = google_compute_backend_bucket.frontend.id
      }
    }
  }
}

resource "google_compute_backend_service" "web_app" {
  name                  = "${var.prefix}-web-app"
  load_balancing_scheme = "EXTERNAL_MANAGED"
  session_affinity      = "GENERATED_COOKIE"

  dynamic "backend" {
    for_each = var.instance_groups

    content {
      group = backend.value
    }
  }

  timeout_sec   = 600
  health_checks = [google_compute_health_check.web_app.id]
}

resource "google_compute_health_check" "web_app" {
  name = "${var.prefix}-web-app"

  unhealthy_threshold = 10

  tcp_health_check {
    port = 80
  }
}

resource "google_compute_global_forwarding_rule" "http_redirect" {
  name                  = "${var.prefix}-web-http-redirect"
  port_range            = "80"
  target                = google_compute_target_http_proxy.http_redirect.id
  ip_address            = google_compute_global_address.lb_web.address
  load_balancing_scheme = "EXTERNAL_MANAGED"
}

resource "google_compute_target_http_proxy" "http_redirect" {
  name    = "${var.prefix}-web-http-redirect"
  url_map = google_compute_url_map.http_redirect.id
}

resource "google_compute_url_map" "http_redirect" {
  name = "${var.prefix}-web-http-redirect"

  default_url_redirect {
    https_redirect = true
    strip_query    = false
  }
}

resource "google_compute_backend_bucket" "frontend" {
  name        = "${var.prefix}-web-frontend"
  bucket_name = var.bucket.name
  enable_cdn  = true
}
