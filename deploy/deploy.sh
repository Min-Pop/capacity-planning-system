#!/usr/bin/env bash
set -Eeuo pipefail

APP_ROOT="${APP_ROOT:-/opt/capacity-planning}"
PROJECT_DIR="${PROJECT_DIR:-${APP_ROOT}/project}"
BACKUP_DIR="${BACKUP_DIR:-${APP_ROOT}/backups}"
LOG_FILE="${LOG_FILE:-${APP_ROOT}/deploy.log}"
SERVICE_NAME="${SERVICE_NAME:-capacity-planning}"
DEPLOY_BRANCH="${DEPLOY_BRANCH:-main}"
HEALTH_URL="${HEALTH_URL:-http://127.0.0.1:3004/health}"
MAX_BACKUPS="${MAX_BACKUPS:-10}"

MODE="${1:-standard}"

log() {
  local line="[$(date '+%Y-%m-%d %H:%M:%S')] $*"
  printf '%s\n' "$line" | tee -a "$LOG_FILE"
}

fail() {
  log "ERROR: $*"
  exit 1
}

require_command() {
  command -v "$1" >/dev/null 2>&1 || fail "Required command not found: $1"
}

run_service_action() {
  local action="$1"
  if command -v systemctl >/dev/null 2>&1 &&
     systemctl cat "${SERVICE_NAME}.service" >/dev/null 2>&1; then
    sudo systemctl "$action" "$SERVICE_NAME"
    return
  fi

  if command -v pm2 >/dev/null 2>&1 &&
     pm2 describe "$SERVICE_NAME" >/dev/null 2>&1; then
    pm2 "$action" "$SERVICE_NAME"
    return
  fi

  if [[ "$action" == "stop" ]]; then
    if [[ -f "${APP_ROOT}/app.pid" ]]; then
      kill "$(cat "${APP_ROOT}/app.pid")" 2>/dev/null || true
      rm -f "${APP_ROOT}/app.pid"
    fi
    return
  fi

  if [[ -f "${APP_ROOT}/app.pid" ]]; then
    kill "$(cat "${APP_ROOT}/app.pid")" 2>/dev/null || true
    rm -f "${APP_ROOT}/app.pid"
  fi
  cd "$PROJECT_DIR"
  nohup npm start >>"${APP_ROOT}/app.log" 2>&1 &
  echo "$!" >"${APP_ROOT}/app.pid"
}

create_backup() {
  local stamp backup_path
  stamp="$(date '+%Y%m%d-%H%M%S')"
  backup_path="${BACKUP_DIR}/backup-${stamp}"
  mkdir -p "$backup_path"

  log "Creating backup at ${backup_path}"
  tar \
    --exclude='./.git' \
    --exclude='./node_modules' \
    --exclude='./client/node_modules' \
    --exclude='./data' \
    --exclude='./uploads' \
    --exclude='./.env' \
    -czf "${backup_path}/code.tar.gz" \
    -C "$PROJECT_DIR" .

  mkdir -p "${backup_path}/state"
  [[ -f "${PROJECT_DIR}/.env" ]] &&
    cp -a "${PROJECT_DIR}/.env" "${backup_path}/state/.env"
  [[ -d "${PROJECT_DIR}/data" ]] &&
    cp -a "${PROJECT_DIR}/data" "${backup_path}/state/data"
  [[ -d "${PROJECT_DIR}/uploads" ]] &&
    cp -a "${PROJECT_DIR}/uploads" "${backup_path}/state/uploads"

  git -C "$PROJECT_DIR" rev-parse HEAD >"${backup_path}/git-commit"

  find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' |
    sort -nr |
    awk "NR>${MAX_BACKUPS} {print \$2}" |
    while IFS= read -r old_backup; do
      [[ -n "$old_backup" ]] && rm -rf -- "$old_backup"
    done
}

pull_code() {
  log "Updating branch ${DEPLOY_BRANCH}"
  cd "$PROJECT_DIR"

  [[ -d .git ]] || fail "${PROJECT_DIR} is not a Git checkout"
  [[ -z "$(git status --porcelain --untracked-files=no)" ]] ||
    fail "Tracked server files have local changes; refusing to overwrite them"

  git fetch --prune origin
  git checkout "$DEPLOY_BRANCH"
  git pull --ff-only origin "$DEPLOY_BRANCH"
  log "Checked out $(git rev-parse --short HEAD)"
}

install_dependencies() {
  log "Installing dependencies"
  cd "$PROJECT_DIR"
  if [[ -f package-lock.json ]]; then
    npm ci --include=dev
  else
    npm install --production=false
  fi

  cd "${PROJECT_DIR}/client"
  if [[ -f package-lock.json ]]; then
    npm ci
  else
    npm install
  fi
}

build_frontend() {
  log "Building frontend"
  cd "${PROJECT_DIR}/client"
  npm run build
  [[ -f "${PROJECT_DIR}/public/dist/index.html" ]] ||
    fail "Frontend build artifact is missing"
}

restart_service() {
  log "Restarting ${SERVICE_NAME}"
  run_service_action restart
}

health_check() {
  local attempt
  log "Checking ${HEALTH_URL}"
  for attempt in $(seq 1 10); do
    if curl --fail --silent --show-error "$HEALTH_URL" >/dev/null; then
      log "Health check passed"
      return 0
    fi
    sleep 2
  done
  fail "Health check failed after 10 attempts"
}

rollback() {
  local latest
  latest="$(find "$BACKUP_DIR" -mindepth 1 -maxdepth 1 -type d -printf '%T@ %p\n' |
    sort -nr | head -n 1 | cut -d' ' -f2-)"
  [[ -n "$latest" ]] || fail "No backup is available"
  [[ -f "${latest}/code.tar.gz" ]] || fail "Backup is incomplete: ${latest}"

  log "Rolling back from ${latest}"
  run_service_action stop

  find "$PROJECT_DIR" -mindepth 1 -maxdepth 1 \
    ! -name '.git' ! -name '.env' ! -name 'data' ! -name 'uploads' \
    -exec rm -rf -- {} +
  tar -xzf "${latest}/code.tar.gz" -C "$PROJECT_DIR"

  if [[ -d "${latest}/state/data" ]]; then
    rm -rf "${PROJECT_DIR}/data"
    cp -a "${latest}/state/data" "${PROJECT_DIR}/data"
  fi
  if [[ -d "${latest}/state/uploads" ]]; then
    rm -rf "${PROJECT_DIR}/uploads"
    cp -a "${latest}/state/uploads" "${PROJECT_DIR}/uploads"
  fi
  [[ -f "${latest}/state/.env" ]] &&
    cp -a "${latest}/state/.env" "${PROJECT_DIR}/.env"

  install_dependencies
  build_frontend
  restart_service
  health_check
  log "Rollback completed"
}

main() {
  mkdir -p "$APP_ROOT" "$BACKUP_DIR"
  touch "$LOG_FILE"

  require_command git
  require_command node
  require_command npm
  require_command curl
  require_command tar

  case "$MODE" in
    standard)
      create_backup
      pull_code
      install_dependencies
      build_frontend
      restart_service
      health_check
      ;;
    --quick|-q)
      pull_code
      install_dependencies
      build_frontend
      restart_service
      health_check
      ;;
    --rollback|-r)
      rollback
      ;;
    *)
      fail "Usage: $0 [--quick|--rollback]"
      ;;
  esac

  log "Deployment completed"
}

main
