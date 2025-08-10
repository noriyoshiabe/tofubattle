output "address" {
  value = {
    lb_web = google_compute_global_address.lb_web
    stun01 = google_compute_address.stun01
  }
}
