resource "google_compute_instance" "redis" {
  name         = "${var.prefix}-redis"
  machine_type = var.machine_type

  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-12"
    }
  }

  metadata_startup_script = replace(file("${path.module}/startup.sh"), "{BUCKET}", var.bucket.name)

  network_interface {
    subnetwork = var.subnet.name

    access_config {}
  }

  service_account {
    email  = var.service_account.redis.email
    scopes = ["cloud-platform"]
  }
}
