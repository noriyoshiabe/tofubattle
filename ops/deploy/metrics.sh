#!/bin/bash

set -e

# Everything comes from the metadata server rather than gcloud: gcloud is a
# Python program that takes 100 MB or more each time it starts, which is a lot
# to spend every minute on a machine with 1 GB of memory.
metadata() {
  curl -sS --fail -H "Metadata-Flavor: Google" "http://metadata.google.internal/computeMetadata/v1/$1"
}

PROJECT_ID=$(metadata project/project-id)
INSTANCE_ID=$(metadata instance/id)
ZONE=$(metadata instance/zone | cut -d'/' -f4)

MEM_TOTAL_KB=$(grep MemTotal /proc/meminfo | awk '{print $2}')
MEM_AVAILABLE_KB=$(grep MemAvailable /proc/meminfo | awk '{print $2}')
MEM_UTILIZATION=$(awk "BEGIN {printf \"%.2f\", ($MEM_TOTAL_KB - $MEM_AVAILABLE_KB) / $MEM_TOTAL_KB}")

# Memory has jumped by about 300 MB for a single sample now and then, with
# nothing in the journal to say why. Listing the largest processes at that
# moment leaves the culprit in the journal next time.
if awk "BEGIN {exit !($MEM_UTILIZATION >= 0.7)}"; then
  echo "Memory utilization is $MEM_UTILIZATION. The largest processes:"
  ps -eo rss,pid,etimes,args --sort=-rss | head -15 | cut -c1-200
fi

DISK_USAGE_PERCENT=$(df -P / | tail -n 1 | awk '{print $5}' | tr -d '%')
DISK_UTILIZATION=$(awk "BEGIN {printf \"%.2f\", $DISK_USAGE_PERCENT / 100}")

WS_CONNECTION_COUNT=$(curl -m 1 http://localhost:9090/ws_stat 2> /dev/null | head -1 | awk '{print $2}')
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

ACCESS_TOKEN=$(metadata instance/service-accounts/default/token | sed -E 's/.*"access_token":"([^"]+)".*/\1/')

curl -sS --fail -o /dev/null -X POST -H "Authorization: Bearer $ACCESS_TOKEN" \
     -H "Content-Type: application/json; charset=utf-8" \
     "https://monitoring.googleapis.com/v3/projects/$PROJECT_ID/timeSeries" \
     --data "$JSON_PAYLOAD"
