resource "google_compute_instance" "redis" {
  name         = "${var.prefix}-redis"
  machine_type = var.redis_machine_type

  boot_disk {
    initialize_params {
      image = "debian-cloud/debian-12"
    }
  }

  metadata_startup_script = "sudo apt install redis-server -y"

  network_interface {
    subnetwork = var.subnet.name

    access_config {}
  }

  service_account {
    email  = var.service_account.email
    scopes = ["cloud-platform"]
  }
}
