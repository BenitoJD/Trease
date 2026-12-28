# Trisea Club — production deployment runbook

Production runs on the **manageserver VPS** (`vm443531336.manageserver.in`,
`45.196.196.10`, Ubuntu 24.04, 1 vCPU / 1 GB RAM) behind **nginx** with a
**Let's Encrypt** certificate for `trisea.club` + `www.trisea.club`.

```
                 ┌──────────────────────────── VPS 45.196.196.10 ───────────────────────────┐
  Browser ──443──▶  nginx (TLS, HTTP/2, gzip, security headers)                             │
  (trisea.club)     │  upstream trisea_app  (written by deploy.sh, reloaded gracefully)     │
                    ├──▶ 127.0.0.1:3101  trisea-blue   (active OR idle slot, Docker container) │
                    └──▶ 127.0.0.1:3102  trisea-green  (idle OR active slot, Docker container) │
                                    │                                                        │
                                    └── /data  ←── bind mount /opt/trisea/data (leads.json)   │
                 └───────────────────────────────────────────────────────────────────────────┘
   :80  → ACME challenge + 301 redirect to https://trisea.club
   :443 www.trisea.club → 301 redirect to https://trisea.club
   Only 22, 80, 443 are open (ufw); app ports bind to 127.0.0.1 only.
```

## Why blue/green

Each deployment starts the **new** container on the idle local port while the
old container keeps serving every request. The script waits for
`/api/health` + the SSR home page to return 200, rewrites the nginx upstream
(`/etc/nginx/conf.d/trisea-upstream.conf`), validates with `nginx -t`, and does
a graceful `systemctl reload nginx` (old workers finish in-flight requests,
new workers immediately hit the new slot). Only then is the old container
stopped with a 30 s drain window. **Any failure before the nginx reload leaves
the old container serving untouched** — there is never a moment without a
healthy upstream and the published port never changes.

For database-free state, the only mutable data (`data/leads.json` from the
join form) lives on the host at `/opt/trisea/data` and is bind-mounted into
whichever container is active, so leads survive every deployment and rollback.

## Server layout

| Path | Purpose |
| --- | --- |
| `/opt/trisea/deploy.sh` | Zero-downtime blue/green script (source of truth: `deploy/deploy.sh`) |
| `/opt/trisea/active_color` | `blue` or `green` — the slot currently serving traffic |
| `/opt/trisea/data/leads.json` | Persisted join-form leads (uid 1001, gitignored) |
| `/opt/trisea/app.env` | Optional runtime env (`TRISEA_LEADS_WEBHOOK=...`), chmod 600 |
| `/etc/nginx/sites-available/trisea.conf` | TLS reverse proxy (source: `deploy/nginx/trisea.conf`) |
| `/etc/nginx/conf.d/trisea-upstream.conf` | Written by `deploy.sh` on every switch |
| `/etc/letsencrypt/live/trisea.club/` | Let's Encrypt certificate (auto-renewed by `certbot.timer`) |
| `/var/www/certbot` | ACME webroot |

## SSH access

Local operator access is configured in `~/.ssh/config` (`Host trisea trisea-prod`):

```sshconfig
Host trisea trisea-prod
    HostName 45.196.196.10
    User root
    IdentityFile ~/.ssh/trisea_deploy
    IdentitiesOnly yes
    StrictHostKeyChecking accept-new
```

- Dedicated key: `~/.ssh/trisea_deploy` (ed25519, comment
  `trisea-club-deploy-20261228`), public key installed in
  `/root/.ssh/authorized_keys` on the VPS.
- The same private key is stored as the GitHub secret `SSH_PRIVATE_KEY` so
  Actions can deploy non-interactively. Rotate by generating a new keypair,
  replacing the `authorized_keys` entry, updating the secret, and verifying with
  `ssh trisea hostname`.
- Root password login via the hosting panel remains enabled as a fallback;
  consider disabling `PasswordAuthentication` in sshd once all operators use
  keys (and after changing the panel password, since it was shared in chat).

## GitHub Actions pipelines

Workflows live in `.github/workflows/`:

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `ci.yml` | PRs, pushes to non-`main` branches, manual | `npm ci` → `tsc --noEmit` → `next build` → boot production server → smoke-test `/api/health`, `/`, `robots.txt`, `sitemap.xml`, `/api/join` (valid + invalid) |
| `deploy.yml` | Push to `main`, manual (`workflow_dispatch`) | **build job:** typecheck → build Docker image with Buildx → push `ghcr.io/benitojd/trisea-club:sha-<full-sha>` + `:latest` (GHA layer cache). **deploy job:** install SSH key/host key → pass short-lived `GITHUB_TOKEN` to the VPS to `docker login ghcr.io` for the deploy only → run `deploy/deploy.sh <image>` over SSH (blue/green swap) → verify `https://trisea.club` health, homepage, HTTP→HTTPS and www redirects |

`deploy.yml` uses `concurrency: production-deploy` (no cancel-in-progress), so
two pushes queue rather than racing. `deploy.sh` also holds a `flock`, making
concurrent or manual deployments safe.

### Required repository secrets

| Secret | Value |
| --- | --- |
| `SSH_PRIVATE_KEY` | Private key `~/.ssh/trisea_deploy` (PEM/OpenSSH format) |
| `SSH_KNOWN_HOSTS` | `ssh-keyscan -H -p 22 -t ed25519 45.196.196.10` output |
| `DEPLOY_HOST` | `45.196.196.10` |
| `DEPLOY_USER` | `root` |
| `DEPLOY_PORT` | `22` |

Set/update them from the repo root:

```bash
gh secret set SSH_PRIVATE_KEY --repo BenitoJD/Trease < ~/.ssh/trisea_deploy
ssh-keyscan -p 22 -t ed25519 45.196.196.10 2>/dev/null | gh secret set SSH_KNOWN_HOSTS --repo BenitoJD/Trease
gh secret set DEPLOY_HOST --repo BenitoJD/Trease --body '45.196.196.10'
gh secret set DEPLOY_USER --repo BenitoJD/Trease --body 'root'
gh secret set DEPLOY_PORT --repo BenitoJD/Trease --body '22'
```

## Manual deploys & operations

```bash
# Trigger a production workflow from main without a new commit
gh workflow run deploy.yml --repo BenitoJD/Trease --ref main
gh run list --repo BenitoJD/Trease --workflow deploy.yml --limit 5
gh run watch --repo BenitoJD/Trease <run-id>

# Deploy a specific image straight from the VPS (already public on GHCR)
ssh trisea 'docker login ghcr.io ... && /opt/trisea/deploy.sh ghcr.io/benitojd/trisea-club:latest'

# Or stream the repo script over SSH (what the workflow does)
ssh trisea 'bash -s -- ghcr.io/benitojd/trisea-club:latest' < deploy/deploy.sh

# Status
ssh trisea 'cat /opt/trisea/active_color; docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"; cat /etc/nginx/conf.d/trisea-upstream.conf; curl -s https://trisea.club/api/health'

# Logs of the active slot
ssh trisea 'docker logs --tail 100 trisea-$(cat /opt/trisea/active_color)'
tail -f /var/log/nginx/trisea.access.log /var/log/nginx/trisea.error.log   # on the VPS

# Leads captured by the form (stored on the VPS, survives redeploys)
ssh trisea 'cat /opt/trisea/data/leads.json'
```

### Rollback

`deploy.yml` and `deploy.sh` deploy immutable `sha-<git-sha>` images (`:latest`
is also pushed). To roll back, trigger `deploy.yml` on the last good commit or
call the server script with that SHA tag:

```bash
ssh trisea 'docker pull ghcr.io/benitojd/trisea-club:sha-<good-sha> && bash -s -- ghcr.io/benitojd/trisea-club:sha-<good-sha>' < deploy/deploy.sh
```

Because the swap is blue/green, rollback is just another zero-downtime deploy.

### What happens if the new version is broken?

1. `docker run` fails → script exits, old slot still live.
2. Health check fails (container crashes or `/api/health` / home page not 200
   within 60 s) → the new container is removed and the old slot keeps serving.
3. `nginx -t` fails after rewriting the upstream → previous upstream is
   restored, new container removed, old slot still live.
4. Failure after nginx reload is practically limited to a nginx reload error,
   in which case the script re-applies the previous upstream and reloads again.

## Fresh-server bootstrap (already completed on this VPS)

For reference if the server is ever rebuilt:

```bash
# 1) Base packages
apt-get update && apt-get install -y docker.io nginx certbot python3-certbot-nginx curl ufw

# 2) Firewall
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw --force enable

# 3) Directories + runtime env placeholder
mkdir -p /opt/trisea/data /var/www/certbot
chown -R 1001:1001 /opt/trisea/data        # container runs as uid 1001 (nextjs)
printf '# TRISEA_LEADS_WEBHOOK=\n' > /opt/trisea/app.env && chmod 600 /opt/trisea/app.env

# 4) DNS: trisea.club and www.trisea.club must already point at the VPS IP.
# 5) Install the HTTP-only bootstrap vhost and obtain a cert (webroot + nginx reload hook)
cp deploy/nginx/bootstrap.conf /etc/nginx/sites-available/trisea.conf
ln -sf /etc/nginx/sites-available/trisea.conf /etc/nginx/sites-enabled/trisea.conf
rm -f /etc/nginx/sites-enabled/default && nginx -t && systemctl reload nginx
certbot certonly --webroot -w /var/www/certbot -d trisea.club -d www.trisea.club \
  --non-interactive --agree-tos -m hello@trisea.club --deploy-hook "systemctl reload nginx"

# 6) Write the initial upstream file, install the TLS vhost, reload nginx
printf 'upstream trisea_app { server 127.0.0.1:3101; keepalive 16; }\n' > /etc/nginx/conf.d/trisea-upstream.conf
cp deploy/nginx/trisea.conf /etc/nginx/sites-available/trisea.conf
nginx -t && systemctl reload nginx

# 7) Install the deploy script and run the first deployment (image from GHCR)
install -m 755 deploy/deploy.sh /opt/trisea/deploy.sh
#   then push to main (or trigger deploy.yml), which pulls the image, starts the
#   blue slot on 3101, health-checks it, and hot-reloads nginx to make it live.
```

Certificate renewal is handled by `certbot.timer` (enabled + active), with the
nginx reload deploy hook; verify with `certbot renew --dry-run` on the server.

## Runtime notes

- Container image: `node:24-bookworm-slim` multi-stage build → Next.js
  `output: "standalone"` (`server.js`), non-root uid 1001, Docker `HEALTHCHECK`
  against `/api/health`.
- Ports: each slot binds `127.0.0.1:3101` / `127.0.0.1:3102` → container `:3000`;
  Docker's published ports are loopback-only, external access goes through nginx.
- Env: `DATA_DIR=/data` (bind mount from `/opt/trisea/data`), `NODE_ENV=production`.
  Add `TRISEA_LEADS_WEBHOOK` to `/opt/trisea/app.env` if you'd rather forward
  leads to a webhook/Zapier/Make endpoint.
- Logs: Docker json-file capped at 10 MB × 3 per slot; nginx access/error logs in
  `/var/log/nginx/trisea.*.log`.
- Static assets (`/_next/static/*`) are served through nginx with
  `Cache-Control: public, max-age=31536000, immutable` (content-hashed by Next).
- `:latest` and `:sha-<full-40-char-sha>` tags are pushed for every main commit.
  Images unused for 14 days are pruned after a successful deploy.
