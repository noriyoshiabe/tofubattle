resource "google_logging_metric" "gce_instance_error_count" {
  name   = "custom/gce_instance_error_count"
  filter = "resource.type=gce_instance AND severity>=ERROR"
  metric_descriptor {
    metric_kind = "DELTA"
    value_type  = "INT64"
  }
}

resource "google_monitoring_metric_descriptor" "custom_memory" {
  type        = "custom.googleapis.com/memory/utilization"
  metric_kind = "GAUGE"
  unit        = "10^2.%"
  value_type  = "DOUBLE"

  metadata {
    sample_period = "60s"
    ingest_delay  = "30s"
  }
}

resource "google_monitoring_metric_descriptor" "custom_disk" {
  type        = "custom.googleapis.com/disk/utilization"
  metric_kind = "GAUGE"
  unit        = "10^2.%"
  value_type  = "DOUBLE"

  metadata {
    sample_period = "60s"
    ingest_delay  = "30s"
  }
}

resource "google_monitoring_metric_descriptor" "custom_nginx_connection_count" {
  type        = "custom.googleapis.com/nginx/connection_count"
  metric_kind = "GAUGE"
  value_type  = "INT64"

  metadata {
    sample_period = "60s"
    ingest_delay  = "30s"
  }
}

resource "google_monitoring_metric_descriptor" "custom_websocket_connection_count" {
  type        = "custom.googleapis.com/websocket/connection_count"
  metric_kind = "GAUGE"
  value_type  = "INT64"

  metadata {
    sample_period = "60s"
    ingest_delay  = "30s"
  }
}

resource "google_monitoring_alert_policy" "gce_cpu_utilization" {
  combiner     = "OR"
  display_name = "GCE CPU Utilization"

  alert_strategy {
    notification_prompts = [
      "OPENED",
      "CLOSED",
    ]
  }

  conditions {
    display_name = "VM Instance - compute/instance/cpu/utilization"

    condition_threshold {
      comparison      = "COMPARISON_GT"
      duration        = "300s"
      filter          = "resource.type = \"gce_instance\" AND metric.type = \"compute.googleapis.com/instance/cpu/utilization\""
      threshold_value = 0.8

      aggregations {
        alignment_period   = "60s"
        per_series_aligner = "ALIGN_MEAN"
      }

      trigger {
        count   = 1
        percent = 0
      }
    }
  }

  notification_channels = [google_monitoring_notification_channel.email.id]
}

resource "google_monitoring_alert_policy" "gce_memory_utilization" {
  display_name = "GCE Memory Utilization"
  combiner     = "OR"

  alert_strategy {
    notification_prompts = [
      "OPENED",
      "CLOSED",
    ]
  }

  conditions {
    display_name = "VM Instance - custom/memory/utilization"

    condition_threshold {
      comparison      = "COMPARISON_GT"
      duration        = "0s"
      filter          = "resource.type = \"gce_instance\" AND metric.type = \"custom.googleapis.com/memory/utilization\""
      threshold_value = 0.8

      aggregations {
        alignment_period   = "60s"
        per_series_aligner = "ALIGN_MEAN"
      }

      trigger {
        count   = 1
        percent = 0
      }
    }
  }

  notification_channels = [google_monitoring_notification_channel.email.id]
}

resource "google_monitoring_alert_policy" "gce_disk_utilization" {
  display_name = "GCE Disk Utilization"
  combiner     = "OR"

  alert_strategy {
    notification_prompts = [
      "OPENED",
      "CLOSED",
    ]
  }

  conditions {
    display_name = "VM Instance - custom/disk/utilization"

    condition_threshold {
      comparison      = "COMPARISON_GT"
      duration        = "0s"
      filter          = "resource.type = \"gce_instance\" AND metric.type = \"custom.googleapis.com/disk/utilization\""
      threshold_value = 0.8

      aggregations {
        alignment_period   = "60s"
        per_series_aligner = "ALIGN_MEAN"
      }

      trigger {
        count   = 1
        percent = 0
      }
    }
  }

  notification_channels = [google_monitoring_notification_channel.email.id]
}

resource "google_monitoring_alert_policy" "gce_error_log" {
  display_name = "GCE Error Log"
  combiner     = "OR"

  alert_strategy {
    auto_close = "1800s"
    notification_prompts = [
      "OPENED",
    ]
  }

  conditions {
    display_name = "VM Instance - logging/user/custom/gce_instance_error_count"

    condition_threshold {
      comparison      = "COMPARISON_GT"
      duration        = "0s"
      filter          = "resource.type = \"gce_instance\" AND metric.type = \"logging.googleapis.com/user/custom/gce_instance_error_count\""
      threshold_value = 0

      aggregations {
        alignment_period   = "60s"
        per_series_aligner = "ALIGN_DELTA"
      }

      trigger {
        count   = 1
        percent = 0
      }
    }
  }

  notification_channels = [google_monitoring_notification_channel.email.id]
}

resource "google_monitoring_notification_channel" "email" {
  display_name = var.email
  type         = "email"
  labels = {
    email_address = var.email
  }
}
