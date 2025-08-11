#!/bin/bash

set -e

PROJECT_ID=$(gcloud config get-value project)
INSTANCE_ID=$(curl -s "http://metadata.google.internal/computeMetadata/v1/instance/id" -H "Metadata-Flavor: Google")
ZONE=$(curl -s "http://metadata.google.internal/computeMetadata/v1/instance/zone" -H "Metadata-Flavor: Google" | cut -d'/' -f4)

VALUES=$(vmstat 1 2 | tail -1 | awk '{print $14, $15}')
IOWAIT=$(echo $VALUES | awk '{print $1}')
IDLE=$(echo $VALUES | awk '{print $2}')
CPU_UTILIZATION=$(awk "BEGIN {printf \"%.2f\", (100 - ($IOWAIT + $IDLE)) / 100}")

MEM_TOTAL_KB=$(grep MemTotal /proc/meminfo | awk '{print $2}')
MEM_AVAILABLE_KB=$(grep MemAvailable /proc/meminfo | awk '{print $2}')
MEM_UTILIZATION=$(awk "BEGIN {printf \"%.2f\", ($MEM_TOTAL_KB - $MEM_AVAILABLE_KB) / $MEM_TOTAL_KB}")

TIMESTAMP=$(date -u +%Y-%m-%dT%H:%M:%SZ)

JSON_PAYLOAD=$(cat << EOF_JSON
{
  "timeSeries": [
    {
      "metric": {
        "type": "custom.googleapis.com/cpu/utilization"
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
          "value": { "doubleValue": "$CPU_UTILIZATION" }
        }
      ]
    },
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
    }
  ]
}
EOF_JSON
)

curl -X POST -H "Authorization: Bearer $(gcloud auth print-access-token)" \
     -H "Content-Type: application/json; charset=utf-8" \
     "https://monitoring.googleapis.com/v3/projects/$PROJECT_ID/timeSeries" \
     --data "$JSON_PAYLOAD"
