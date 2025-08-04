resource "google_compute_network" "vpc" {
  name                    = "${var.prefix}"
  auto_create_subnetworks = false
  routing_mode            = "REGIONAL"
  mtu                     = 1460
}

resource "google_compute_subnetwork" "subnet" {
  name          = "${var.prefix}-${var.region}"
  ip_cidr_range = "10.0.0.0/24"
  network       = google_compute_network.vpc.id
}
