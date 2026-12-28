#!/usr/bin/env bash
# Trisea Club — zero-downtime blue/green deploy (runs on the production VPS).
#
# Traffic path: client -> nginx (TLS, :443) -> HAProxy (127.0.0.1:3100)
#               -> active slot (blue 127.0.0.1:3101 | green 127.0.0.1:3102)
#
# Usage:
#   ./deploy.sh ghcr.io/benitojd/trisea-club:latest
#   ssh trisea 'bash -s -- ghcr.io/benitojd/trisea-club:sha-<sha>' < deploy/deploy.sh
#
# How it works (never reloads nginx, never restarts HAProxy):
#   1. Pulls the new image while the current container keeps serving traffic.
#   2. Starts the new image in the idle slot (kept in HAProxy MAINT).
#   3. Waits until /api/health and the home page respond correctly.
#   4. Sets the new slot READY in HAProxy and waits for its health check = UP.
#   5. Sets the old slot DRAIN: new connections go only to the new slot while
#      in-flight requests finish on the old one.
#   6. After a drain window sets the old slot MAINT, removes its container and
#      records the new active slot.
# Any failure before step 4 leaves the old slot serving, untouched.
set -euo pipefail

IMAGE_REF="${1:?usage: deploy.sh <image-ref> [health-timeout-seconds]}"
HEALTH_TIMEOUT="${2:-60}"

BACKEND="trisea_app"
BLUE_PORT=3101
GREEN_PORT=3102
STATE_DIR="/opt/trisea"
ACTIVE_FILE="$STATE_DIR/active_color"
DATA_DIR="$STATE_DIR/data"
ENV_FILE="$STATE_DIR/app.env"
HAPROXY_SOCKET="/run/haproxy/admin.sock"
LOCK_FILE="/var/lock/trisea-deploy.lock"
DRAIN_SECONDS="${DRAIN_SECONDS:-5}"

log() { printf '[deploy %s] %s\n' "$(date -u +%H:%M:%S)" "$*"; }
die() { printf '[deploy ERROR] %s\n' "$*" >&2; exit 1; }

# Serialise deployments (exit immediately if another deploy holds the lock).
exec 9>"$LOCK_FILE"
flock -n 9 || die "another deployment is already in progress"

command -v socat >/dev/null 2>&1 || die "socat is required for the HAProxy Runtime API"
systemctl is-active --quiet haproxy || die "haproxy is not running; refusing to deploy"
[ -S "$HAPROXY_SOCKET" ] || die "HAProxy admin socket $HAPROXY_SOCKET not found"

haproxy_cmd() {
  printf '%s\n' "$1" | socat - UNIX-CONNECT:"$HAPROXY_SOCKET" >/dev/null 2>&1
}

server_field() { # $1 = slot, $2 = CSV column number (18 = status)
  local out
  out="$(printf 'show stat\n' | socat - UNIX-CONNECT:"$HAPROXY_SOCKET" 2>/dev/null)"
  printf '%s\n' "$out" | awk -F, -v b="$BACKEND" -v s="$1" -v c="$2" \
    '$1==b && $2==s { gsub(/\r/,"",$c); val=$c } END { print val }'
}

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

# Ensure the idle slot is parked in HAProxy before touching its container, and
# make sure no leftover container from an interrupted deploy is still around.
haproxy_cmd "set server ${BACKEND}/${TARGET} state maint"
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

log "starting trisea-${TARGET} on 127.0.0.1:${NEW_PORT} (not in HAProxy yet)"
if ! docker run "${RUN_ARGS[@]}" "$IMAGE_REF" >/dev/null; then
  die "docker run failed (old version ${ACTIVE} is still serving)"
fi

cleanup_new() {
  haproxy_cmd "set server ${BACKEND}/${TARGET} state maint"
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

# Enable the new slot in HAProxy. Until it is confirmed UP, the old slot is
# still READY so traffic is never interrupted.
log "enabling ${TARGET} in HAProxy"
haproxy_cmd "set server ${BACKEND}/${TARGET} state ready"

UP=0
for ((i = 1; i <= 20; i++)); do
  STATUS="$(server_field "$TARGET" 18 | head -1)"
  if [[ "$STATUS" == UP* ]]; then
    UP=1
    break
  fi
  sleep 1
done

if [ "$UP" != "1" ]; then
  log "HAProxy did not mark ${TARGET} UP (last status: ${STATUS:-unknown}) — keeping ${ACTIVE} live"
  docker logs --tail 80 "trisea-${TARGET}" >&2 || true
  cleanup_new
  die "deployment aborted; old version ${ACTIVE} was not touched"
fi
log "HAProxy reports ${TARGET} UP"

# Switch new connections to the new slot and gracefully drain the old one.
# Remember the old image ref so we can keep it for instant rollback.
OLD_IMAGE_REF=""
if [ -n "$OLD_PORT" ] && [ "$ACTIVE" != "none" ] && [ "$ACTIVE" != "$TARGET" ]; then
  OLD_IMAGE_REF="$(docker inspect -f '{{.Config.Image}}' "trisea-${ACTIVE}" 2>/dev/null || true)"
  log "draining old slot ${ACTIVE} in HAProxy (new connections now go to ${TARGET})"
  haproxy_cmd "set server ${BACKEND}/${ACTIVE} state drain"
  sleep "$DRAIN_SECONDS"

  # Belt & braces: verify the new slot is still healthy before removing the old container.
  if ! curl -fsS --max-time 3 "http://127.0.0.1:${NEW_PORT}/api/health" >/dev/null 2>&1; then
    log "new slot became unhealthy during drain — re-enabling ${ACTIVE}"
    haproxy_cmd "set server ${BACKEND}/${ACTIVE} state ready"
    cleanup_new
    die "deployment aborted during drain; restored ${ACTIVE}"
  fi

  haproxy_cmd "set server ${BACKEND}/${ACTIVE} state maint"
  log "old slot ${ACTIVE} drained; stopping trisea-${ACTIVE}"
  docker stop -t 30 "trisea-${ACTIVE}" >/dev/null 2>&1 || true
  docker rm -f "trisea-${ACTIVE}" >/dev/null 2>&1 || true
fi

echo "$TARGET" > "$ACTIVE_FILE"

# Keep only the deployed image, the previous image (for rollback) and :latest.
REPO="${IMAGE_REF%:*}"
if [ -n "$REPO" ] && [ "$REPO" != "$IMAGE_REF" ]; then
  while IFS= read -r ref; do
    [ -n "$ref" ] || continue
    case "$ref" in
      "$IMAGE_REF"|"$OLD_IMAGE_REF"|"${REPO}:latest") continue ;;
      *":<none>"|"<none>:<none>") continue ;;
    esac
    docker rmi "$ref" >/dev/null 2>&1 || true
  done < <(docker images --format '{{.Repository}}:{{.Tag}}' "$REPO" | sort -u)
fi
# Dangling layers only (tagged images kept above are left alone).
docker image prune -f >/dev/null 2>&1 || true

log "deployment complete — active=${TARGET} port=${NEW_PORT} image=${IMAGE_REF}"
curl -fsS --max-time 3 "http://127.0.0.1:${NEW_PORT}/api/health" || true
echo
