resource "google_compute_instance_template" "app" {
  name_prefix  = "${var.prefix}-app"
  machine_type = var.machine_type

  disk {
    source_image = "debian-cloud/debian-12"
  }

  metadata_startup_script = replace(file("${path.module}/startup.sh"), "{BUCKET}", var.bucket.name)

  network_interface {
    subnetwork = var.subnet.name

    access_config {}
  }

  tags = ["http-server"]

  service_account {
    email  = var.service_account.app.email
    scopes = ["cloud-platform"]
  }

  lifecycle {
    create_before_destroy = true
  }
}

resource "google_compute_region_instance_group_manager" "app" {
  name = "${var.prefix}-app"

  base_instance_name = "${var.prefix}-app"
  target_size        = var.min_replicas

  version {
    instance_template = google_compute_instance_template.app.id
  }

  auto_healing_policies {
    health_check      = google_compute_health_check.app.id
    initial_delay_sec = 300
  }

  named_port {
    name = "http"
    port = 80
  }
}

resource "google_compute_health_check" "app" {
  name = "${var.prefix}-app"

  unhealthy_threshold = 10

  tcp_health_check {
    port = 80
  }
}

resource "google_compute_autoscaler" "default" {
  name = "${var.prefix}-app"

  target = google_compute_region_instance_group_manager.app.id

  autoscaling_policy {
    min_replicas = var.min_replicas
    max_replicas = var.max_replicas

    cpu_utilization {
      target = 0.7
    }

    cooldown_period = 300
  }
}
