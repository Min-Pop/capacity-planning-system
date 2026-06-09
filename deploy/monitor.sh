#!/usr/bin/env bash
set -u

SERVICE_NAME="${SERVICE_NAME:-capacity-planning}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3004/health}"
ALERT_WEBHOOK="${ALERT_WEBHOOK:-}"

if curl --fail --silent "$HEALTH_URL" >/dev/null; then
  exit 0
fi

message="Capacity planning health check failed on $(hostname) at $(date '+%Y-%m-%d %H:%M:%S')"
printf '%s\n' "$message"

if [[ -n "$ALERT_WEBHOOK" ]]; then
  escaped="${message//\"/\\\"}"
  curl --silent --show-error --request POST "$ALERT_WEBHOOK" \
    --header 'Content-Type: application/json' \
    --data "{\"msg_type\":\"text\",\"content\":{\"text\":\"${escaped}\"}}" \
    >/dev/null || true
fi

sudo systemctl restart "$SERVICE_NAME"
sleep 5
curl --fail --silent "$HEALTH_URL" >/dev/null
