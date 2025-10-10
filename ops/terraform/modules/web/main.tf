resource "google_compute_address" "web01" {
  name = "${var.prefix}-web01"
}

resource "google_compute_instance" "web01" {
  name         = "${var.prefix}-web01"
  machine_type = var.machine_type

  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-12"
    }
  }

  metadata_startup_script = replace(replace(file("${path.module}/startup.sh"), "{BUCKET}", var.bucket.name), "{HOSTNAME01}", "${var.prefix}-web01")

  network_interface {
    subnetwork = var.subnet.name

    access_config {
      nat_ip = google_compute_address.web01.address
    }
  }

  tags = [
    "http-server",
    "stun-server",
  ]

  service_account {
    email  = var.service_account.web.email
    scopes = ["cloud-platform"]
  }

  metadata = {
    ssh-keys = var.sshkey
  }
}

resource "google_compute_instance_group" "web" {
  name = "${var.prefix}-web"

  instances = [
    google_compute_instance.web01.id,
  ]

  named_port {
    name = "http"
    port = 80
  }
}
