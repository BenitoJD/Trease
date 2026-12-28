#!/usr/bin/env bash
# Trisea Club — zero-downtime blue/green deploy (runs on the production VPS).
#
# Usage:
#   ./deploy.sh ghcr.io/benitojd/trisea-club:latest
#   ssh trisea 'bash -s -- ghcr.io/benitojd/trisea-club:sha-<sha>' < deploy/deploy.sh
#
# How it works:
#   1. Pulls the new image while the current container keeps serving traffic.
#   2. Starts the new image in the idle slot (blue :3101 / green :3102).
#   3. Waits until /api/health and the home page respond correctly.
#   4. Rewrites the nginx upstream, validates it (`nginx -t`) and hot-reloads nginx.
#   5. Drains & removes the old container; records the new active slot.
# If any step fails before the nginx switch, the old container is left untouched.
set -euo pipefail

IMAGE_REF="${1:?usage: deploy.sh <image-ref> [health-timeout-seconds]}"
HEALTH_TIMEOUT="${2:-60}"

BLUE_PORT=3101
GREEN_PORT=3102
STATE_DIR="/opt/trisea"
ACTIVE_FILE="$STATE_DIR/active_color"
UPSTREAM_FILE="/etc/nginx/conf.d/trisea-upstream.conf"
DATA_DIR="$STATE_DIR/data"
ENV_FILE="$STATE_DIR/app.env"
LOCK_FILE="/var/lock/trisea-deploy.lock"

log() { printf '[deploy %s] %s\n' "$(date -u +%H:%M:%S)" "$*"; }
die() { printf '[deploy ERROR] %s\n' "$*" >&2; exit 1; }

# Serialise deployments (exit immediately if another deploy holds the lock).
exec 9>"$LOCK_FILE"
flock -n 9 || die "another deployment is already in progress"

mkdir -p "$DATA_DIR"
# The container runs as uid 1001 (nextjs); keep the mounted leads directory writable.
chown -R 1001:1001 "$DATA_DIR" 2>/dev/null || true

ACTIVE="none"
if [ -f "$ACTIVE_FILE" ]; then
  ACTIVE="$(tr -d '[:space:]' < "$ACTIVE_FILE")"
fi

case "$ACTIVE" in
  blue)  TARGET="green"; NEW_PORT="$GREEN_PORT"; OLD_PORT="$BLUE_PORT" ;;
  green) TARGET="blue";  NEW_PORT="$BLUE_PORT";  OLD_PORT="$GREEN_PORT" ;;
  *)     TARGET="blue";  NEW_PORT="$BLUE_PORT";  OLD_PORT="" ;;
esac

log "active=${ACTIVE} target=${TARGET}:${NEW_PORT} image=${IMAGE_REF}"

log "pulling image"
if ! docker pull -q "$IMAGE_REF" >/dev/null; then
  die "docker pull failed for ${IMAGE_REF} (old version ${ACTIVE} is still serving)"
fi

# The idle slot may hold a leftover container from an interrupted earlier deploy.
docker rm -f "trisea-${TARGET}" >/dev/null 2>&1 || true

RUN_ARGS=(
  -d
  --name "trisea-${TARGET}"
  --restart unless-stopped
  --label "trisea.slot=${TARGET}"
  --label "trisea.image=${IMAGE_REF}"
  -p "127.0.0.1:${NEW_PORT}:3000"
  -v "${DATA_DIR}:/data"
  -e "DATA_DIR=/data"
  -e "NODE_ENV=production"
  --log-driver json-file
  --log-opt max-size=10m
  --log-opt max-file=3
)
# Optional runtime env (e.g. TRISEA_LEADS_WEBHOOK); skip if only comments/blanks.
if [ -f "$ENV_FILE" ] && grep -qE '^[[:space:]]*[A-Za-z_][A-Za-z0-9_]*=' "$ENV_FILE"; then
  RUN_ARGS+=(--env-file "$ENV_FILE")
fi

log "starting trisea-${TARGET} on 127.0.0.1:${NEW_PORT}"
if ! docker run "${RUN_ARGS[@]}" "$IMAGE_REF" >/dev/null; then
  die "docker run failed (old version ${ACTIVE} is still serving)"
fi

cleanup_new() {
  docker rm -f "trisea-${TARGET}" >/dev/null 2>&1 || true
}

log "waiting for health check (timeout ${HEALTH_TIMEOUT}s)"
READY=0
for ((i = 1; i <= HEALTH_TIMEOUT; i++)); do
  if curl -fsS --max-time 2 "http://127.0.0.1:${NEW_PORT}/api/health" >/dev/null 2>&1 \
    && curl -fsS --max-time 4 "http://127.0.0.1:${NEW_PORT}/" 2>/dev/null | grep -q "Trisea Club"; then
    READY=1
    break
  fi
  # Stop waiting if the container crashed / exited.
  if ! docker ps --format '{{.Names}}' | grep -qx "trisea-${TARGET}"; then
    break
  fi
  sleep 1
done

if [ "$READY" != "1" ]; then
  log "new container did not become healthy — keeping ${ACTIVE} live"
  docker logs --tail 80 "trisea-${TARGET}" >&2 || true
  cleanup_new
  die "deployment aborted; old version ${ACTIVE} was not touched"
fi
log "new container is healthy"

# Keep a copy of the current upstream so we can roll back the switch on error.
PREV_UPSTREAM=""
if [ -f "$UPSTREAM_FILE" ]; then
  PREV_UPSTREAM="$(cat "$UPSTREAM_FILE")"
fi

restore_upstream() {
  if [ -n "$PREV_UPSTREAM" ]; then
    printf '%s\n' "$PREV_UPSTREAM" > "$UPSTREAM_FILE"
  else
    rm -f "$UPSTREAM_FILE"
  fi
}

cat > "$UPSTREAM_FILE" <<EOF
# Managed by /opt/trisea/deploy.sh — do not edit by hand.
upstream trisea_app {
    server 127.0.0.1:${NEW_PORT} max_fails=3 fail_timeout=10s;
    keepalive 16;
}
EOF

if ! nginx -t >/dev/null 2>&1; then
  restore_upstream
  cleanup_new
  die "nginx -t failed after upstream switch; reverted and kept ${ACTIVE} live"
fi

log "hot-reloading nginx -> 127.0.0.1:${NEW_PORT}"
if ! systemctl reload nginx; then
  restore_upstream
  nginx -t >/dev/null 2>&1 || true
  systemctl reload nginx >/dev/null 2>&1 || true
  cleanup_new
  die "nginx reload failed; reverted and kept ${ACTIVE} live"
fi

# nginx graceful reload: old workers finish in-flight requests while new workers
# already proxy to the new container. Give connections a moment to drain, then
# stop the old slot.
if [ -n "$OLD_PORT" ] && [ "$ACTIVE" != "none" ] && [ "$ACTIVE" != "$TARGET" ]; then
  log "draining old container trisea-${ACTIVE}"
  sleep 3
  docker stop -t 30 "trisea-${ACTIVE}" >/dev/null 2>&1 || true
  docker rm -f "trisea-${ACTIVE}" >/dev/null 2>&1 || true
fi

echo "$TARGET" > "$ACTIVE_FILE"

# Best-effort cleanup of images unused for 14 days (the just-deployed one is in use).
docker image prune -af --filter "until=336h" >/dev/null 2>&1 || true

log "deployment complete — active=${TARGET} port=${NEW_PORT} image=${IMAGE_REF}"
curl -fsS --max-time 3 "http://127.0.0.1:${NEW_PORT}/api/health" || true
echo
