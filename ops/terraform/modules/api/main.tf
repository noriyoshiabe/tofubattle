resource "google_compute_address" "api01" {
  name = "${var.prefix}-api01"
}

resource "google_compute_instance" "api01" {
  name         = "${var.prefix}-api01"
  machine_type = var.machine_type

  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-12"
    }
  }

  network_interface {
    subnetwork = var.subnet.name

    access_config {
      nat_ip = google_compute_address.api01.address
    }
  }

  tags = [
    "http-server",
    "https-server",
    "stun-server",
    "turn-server",
  ]

  service_account {
    email  = var.service_account.api.email
    scopes = ["cloud-platform"]
  }

  metadata = {
    ssh-keys = var.sshkey
  }
}
