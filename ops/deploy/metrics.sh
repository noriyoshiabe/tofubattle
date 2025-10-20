#!/bin/bash

set -e

PROJECT_ID=$(gcloud config get-value project)
INSTANCE_ID=$(curl -s "http://metadata.google.internal/computeMetadata/v1/instance/id" -H "Metadata-Flavor: Google")
ZONE=$(curl -s "http://metadata.google.internal/computeMetadata/v1/instance/zone" -H "Metadata-Flavor: Google" | cut -d'/' -f4)

MEM_TOTAL_KB=$(grep MemTotal /proc/meminfo | awk '{print $2}')
MEM_AVAILABLE_KB=$(grep MemAvailable /proc/meminfo | awk '{print $2}')
MEM_UTILIZATION=$(awk "BEGIN {printf \"%.2f\", ($MEM_TOTAL_KB - $MEM_AVAILABLE_KB) / $MEM_TOTAL_KB}")

DISK_USAGE_PERCENT=$(df -P / | tail -n 1 | awk '{print $5}' | tr -d '%')
DISK_UTILIZATION=$(awk "BEGIN {printf \"%.2f\", $DISK_USAGE_PERCENT / 100}")

NGINX_CONNECTION_COUNT=$(curl -m 1 http://localhost/nginx_status 2> /dev/null | head -1 | awk '{print $3 - 1}')
NGINX_CONNECTION_COUNT=${NGINX_CONNECTION_COUNT:-0}

WS_CONNECTION_COUNT=$(curl -m 1 http://localhost:8080/ws_stat 2> /dev/null | head -1 | awk '{print $2}')
WS_CONNECTION_COUNT=${WS_CONNECTION_COUNT:-0}

TIMESTAMP=$(date -u +%Y-%m-%dT%H:%M:%SZ)

JSON_PAYLOAD=$(cat << EOF_JSON
{
  "timeSeries": [
    {
      "metric": {
        "type": "custom.googleapis.com/memory/utilization"
      },
      "resource": {
        "type": "gce_instance",
        "labels": {
          "project_id": "$PROJECT_ID",
          "instance_id": "$INSTANCE_ID",
          "zone": "$ZONE"
        }
      },
      "metricKind": "GAUGE",
      "valueType": "DOUBLE",
      "unit": "10^2.%",
      "points": [
        {
          "interval": { "endTime": "$TIMESTAMP" },
          "value": { "doubleValue": "$MEM_UTILIZATION" }
        }
      ]
    },
    {
      "metric": {
        "type": "custom.googleapis.com/disk/utilization"
      },
      "resource": {
        "type": "gce_instance",
        "labels": {
          "project_id": "$PROJECT_ID",
          "instance_id": "$INSTANCE_ID",
          "zone": "$ZONE"
        }
      },
      "metricKind": "GAUGE",
      "valueType": "DOUBLE",
      "unit": "10^2.%",
      "points": [
        {
          "interval": { "endTime": "$TIMESTAMP" },
          "value": { "doubleValue": "$DISK_UTILIZATION" }
        }
      ]
    },
    {
      "metric": {
        "type": "custom.googleapis.com/nginx/connection_count"
      },
      "resource": {
        "type": "gce_instance",
        "labels": {
          "project_id": "$PROJECT_ID",
          "instance_id": "$INSTANCE_ID",
          "zone": "$ZONE"
        }
      },
      "metricKind": "GAUGE",
      "valueType": "INT64",
      "points": [
        {
          "interval": { "endTime": "$TIMESTAMP" },
          "value": { "int64Value": "$NGINX_CONNECTION_COUNT" }
        }
      ]
    },
    {
      "metric": {
        "type": "custom.googleapis.com/websocket/connection_count"
      },
      "resource": {
        "type": "gce_instance",
        "labels": {
          "project_id": "$PROJECT_ID",
          "instance_id": "$INSTANCE_ID",
          "zone": "$ZONE"
        }
      },
      "metricKind": "GAUGE",
      "valueType": "INT64",
      "points": [
        {
          "interval": { "endTime": "$TIMESTAMP" },
          "value": { "int64Value": "$WS_CONNECTION_COUNT" }
        }
      ]
    }
  ]
}
EOF_JSON
)

curl -X POST -H "Authorization: Bearer $(gcloud auth print-access-token)" \
     -H "Content-Type: application/json; charset=utf-8" \
     "https://monitoring.googleapis.com/v3/projects/$PROJECT_ID/timeSeries" \
     --data "$JSON_PAYLOAD"
