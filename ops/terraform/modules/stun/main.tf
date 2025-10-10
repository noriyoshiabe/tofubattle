resource "google_compute_address" "stun01" {
  name = "${var.prefix}-stun01"
}

resource "google_compute_instance" "stun01" {
  name         = "${var.prefix}-stun01"
  machine_type = var.machine_type

  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-12"
    }
  }

  metadata_startup_script = replace(file("${path.module}/startup.sh"), "{BUCKET}", var.bucket.name)

  network_interface {
    subnetwork = var.subnet.name

    access_config {
      nat_ip = google_compute_address.stun01.address
    }
  }

  tags = ["stun-server"]

  service_account {
    email  = var.service_account.stun.email
    scopes = ["cloud-platform"]
  }
}
