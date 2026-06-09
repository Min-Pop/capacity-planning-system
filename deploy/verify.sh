#!/usr/bin/env bash
set -u

APP_ROOT="${APP_ROOT:-/opt/capacity-planning}"
PROJECT_DIR="${PROJECT_DIR:-${APP_ROOT}/project}"
SERVICE_NAME="${SERVICE_NAME:-capacity-planning}"
APP_URL="${APP_URL:-http://127.0.0.1:3004}"
failures=0

check() {
  local label="$1"
  shift
  printf '%-34s' "$label"
  if "$@" >/dev/null 2>&1; then
    printf 'OK\n'
  else
    printf 'FAILED\n'
    failures=$((failures + 1))
  fi
}

check "systemd service" systemctl is-active --quiet "$SERVICE_NAME"
check "port 3004" bash -c "ss -tln | grep -q ':3004 '"
check "health endpoint" curl --fail --silent "${APP_URL}/health"
check "frontend page" bash -c "curl --fail --silent '${APP_URL}/' | grep -Eqi '<!doctype html|<html'"
check "JSON database" test -s "${PROJECT_DIR}/data/db.json"

if [[ -f "${PROJECT_DIR}/data/app.db" ]]; then
  check "SQLite database" test -s "${PROJECT_DIR}/data/app.db"
fi

if (( failures > 0 )); then
  printf '\n%d verification check(s) failed.\n' "$failures"
  exit 1
fi

printf '\nAll deployment checks passed.\n'
