resource "google_compute_global_address" "lb_web" {
  name = "${var.prefix}-lb-web"
}

resource "google_compute_address" "stun01" {
  name = "${var.prefix}-stun01"
}
