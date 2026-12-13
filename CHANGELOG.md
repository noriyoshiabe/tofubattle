# Changelog

All notable changes to Tofu are recorded in this file. The version covers the
frontend and the server together.

## 1.4.0 - 2026-12-13

### Added

- A release notes page at `/release-notes/` in English and Japanese, linked
  from the information modal. It summarizes the changes for players.
- On PC, the screen before a game lists the controls. Enter starts the game
  there, and takes revenge after being killed.

### Changed

- On PC, WASD moves as well as the arrow keys, at full speed unless Shift is
  held to walk. Space toggles auto fire, and the left mouse button fires while
  pressed. Auto fire is off when a game starts and carries over to a revenge.
- During a game the cursor on PC is a crosshair, and the context menu does not
  open.
- The notice that PC browsers are not recommended is removed.

### Fixed

- On iOS Safari, the toolbar did not stay collapsed after rotating the title
  screen to landscape. The links in its bottom corners fade in after the
  rotation instead of jumping down.
- Keys held when the window lost focus stayed pressed.
- PCs could scroll the page by a few pixels.
- A GET to `/ws` without a WebSocket upgrade, which scanners send, got a 500
  and was logged as an error, setting off the error log alert. It now gets a
  400.

## 1.3.0 - 2026-12-13

### Added

- Settings have a choice of how many NPCs can join a sandbox game, from one
  to three. More NPCs still join after two and five kills, up to that number.

### Changed

- The NPC aims like a player turning the pad: its aim turns at a limited
  speed and drifts around the target instead of jumping from shot to shot.
  It waits a moment before it starts aiming at a new target.
- Difficulty now sets how fast the NPC aims and reacts, how often it picks a
  new target and turns while dodging, how close it fights, and how it flees.
  The fire interval is the same at every difficulty.
- The NPC flees only a set number of times a life and for a few seconds at a
  time, instead of running until it dies. On Easy it never flees and does
  not ram players off the stage.
- The NPC settings are grouped under their own heading, and the settings
  dialog scrolls when it does not fit, as on phones in landscape.

## 1.2.1 - 2026-12-13

### Changed

- The server starts a few connection acceptors on each listener instead of
  100, to use less memory. It still takes as many connections as before.
- The metrics cron gets the project and its access token from the metadata
  server instead of gcloud, and logs the largest processes when memory use is
  high.
- The memory alert fires only when memory use stays high for five minutes.
- The server has a swap file and a cap on the journal, and runs without
  rsyslog, exim4, haveged, the OS Config agent and guest agent telemetry.

### Fixed

- The output of the metrics cron was mailed to a local mailbox every minute.
- Requests that are not HTTP, which scanners send to ports 80 and 443, were
  logged as errors and set off the error log alert. They are no longer logged.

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
