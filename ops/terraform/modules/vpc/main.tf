resource "google_compute_network" "vpc" {
  name                    = var.prefix
  auto_create_subnetworks = false
  routing_mode            = "REGIONAL"
  mtu                     = 1460
}

resource "google_compute_subnetwork" "subnet" {
  name          = "${var.prefix}-${var.region}"
  ip_cidr_range = "10.0.0.0/24"
  network       = google_compute_network.vpc.id
}

resource "google_compute_firewall" "ssh" {
  name    = "${var.prefix}-allow-ssh"
  network = google_compute_network.vpc.name

  allow {
    protocol = "tcp"
    ports    = ["22"]
  }

  source_ranges = ["0.0.0.0/0"]
}

resource "google_compute_firewall" "internal" {
  name    = "${var.prefix}-allow-internal"
  network = google_compute_network.vpc.name

  allow {
    protocol = "tcp"
    ports    = ["0-65535"]
  }

  allow {
    protocol = "udp"
    ports    = ["0-65535"]
  }

  allow {
    protocol = "icmp"
  }

  source_ranges = ["10.0.0.0/9"]
}

resource "google_compute_firewall" "http" {
  name    = "${var.prefix}-allow-http"
  network = google_compute_network.vpc.name

  allow {
    protocol = "tcp"
    ports    = ["80"]
  }

  source_ranges = ["0.0.0.0/0"]
  target_tags   = ["http-server"]
}

resource "google_compute_firewall" "https" {
  name    = "${var.prefix}-allow-https"
  network = google_compute_network.vpc.name

  allow {
    protocol = "tcp"
    ports    = ["443"]
  }

  source_ranges = ["0.0.0.0/0"]
  target_tags   = ["https-server"]
}

resource "google_compute_firewall" "stun" {
  name    = "${var.prefix}-allow-stun"
  network = google_compute_network.vpc.name

  allow {
    protocol = "udp"
    ports    = ["3478"]
  }

  source_ranges = ["0.0.0.0/0"]
  target_tags   = ["stun-server"]
}

# TURN over TCP on the STUN port, and the UDP ports the TURN server relays
# from, picked from the dynamic port range (TURN_RELAY_PORT_MIN and MAX).
# TURN over TLS shares 443 with the API.
resource "google_compute_firewall" "turn" {
  name    = "${var.prefix}-allow-turn"
  network = google_compute_network.vpc.name

  allow {
    protocol = "tcp"
    ports    = ["3478"]
  }

  allow {
    protocol = "udp"
    ports    = ["49152-65535"]
  }

  source_ranges = ["0.0.0.0/0"]
  target_tags   = ["turn-server"]
}
