# Changelog

All notable changes to Tofu are recorded in this file. The version covers the
frontend and the server together.

## 1.2.0 - 2026-12-13

### Added

- A TURN server, so that players on networks that block UDP, such as offices,
  can play online. Clients reach it over UDP or TCP on port 3478, or over TLS
  on port 443 under its own host name, and peers are relayed over UDP.
- `GET /api/ice-servers`, which gives the STUN and TURN servers with TURN
  credentials that last an hour.

### Changed

- Peers get their STUN and TURN servers from the API instead of building the
  STUN URL themselves.

### Removed

- The STUN reachability check on the top page, the modal it opened, and the
  page on the requirements for WebRTC.

## 1.1.0 - 2026-12-12

### Changed

- Rewrote the server in Elixir. The WebSocket protocol is unchanged, so the
  frontend needs no update.
- The STUN server runs in the same process as the API server.
- The game settings are saved in a file instead of Redis.
- The admin pages return indented JSON.
- The admin page for Redis statistics shows BEAM statistics instead, and the
  operation that flushed Redis resets all rooms and connections instead.

### Fixed

- The `time` message answered `0` as the client time when it had a fraction.
  It now returns the client time as sent.

### Removed

- The Go server and Redis.
- The `redis` key of `/api/status`.

### Added

- LICENSE and this changelog.

## 1.0.5 - 2026-10-30

_Tagged afterwards._

The last version with the Go server.

### Fixed

- The systemd services were not enabled at boot.

## 1.0.4 - 2025-10-22

_Tagged afterwards._

### Changed

- The Go server serves HTTPS itself, without Nginx, and redirects HTTP to
  HTTPS. A certbot deploy hook restarts it when the certificate is renewed.

### Removed

- Nginx, with its connection count metric.

## 1.0.3 - 2025-10-21

_Tagged afterwards._

### Added

- A custom metric for the WebSocket connection count, from a stat API that the
  server serves only to the machine itself.

### Fixed

- The Nginx connection count included the status check requests.

## 1.0.2 - 2025-10-20

_Tagged afterwards on the deployed commit, whose `package.json` says 1.0.1._

### Changed

- Replaced the sitemap plugin with an SEO plugin and updated `robots.txt`.

### Added

- A custom metric for the Nginx connection count.

## 1.0.1 - 2025-10-20

### Changed

- The frontend is served from S3 and CloudFront, and the server accepts
  cross-origin requests from it.
- Tuned Nginx for WebSocket connections.
- Extended the CloudFront cache TTL for error responses.

### Added

- A sitemap.
- A custom metric and an alert for disk utilization.

### Fixed

- A failure to send a WebSocket message could leave the player unable to return
  to the top screen.

## 1.0.0 - 2025-10-12

The first release.
