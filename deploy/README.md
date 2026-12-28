# Trisea Club: production deployment runbook

Production runs on the **manageserver VPS** (`vm443531336.manageserver.in`,
`45.196.196.10`, Ubuntu 24.04, 1 vCPU / 1 GB RAM):

```
                 ┌────────────────────────────── VPS 45.196.196.10 ─────────────────────────────┐
  Browser ──443──▶  nginx  (TLS, HTTP/2, gzip, HSTS + security headers)                        │
  (trisea.club)     │  static proxy_pass http://127.0.0.1:3100 (never reloaded during deploys) │
                    ▼                                                                           │
                    HAProxy 127.0.0.1:3100  (backend trisea_app, HTTP health checks)             │
                    ├──▶ 127.0.0.1:3101  trisea-blue   (one slot active, the other parked)       │
                    └──▶ 127.0.0.1:3102  trisea-green  (state switched via Runtime API)         │
                                    │                                                           │
                                    └── /data ←── bind mount /opt/trisea/data (leads.json)     │
                 └──────────────────────────────────────────────────────────────────────────────┘
   :80  → ACME challenge + 301 redirect to https://trisea.club
   :443 www.trisea.club → 301 redirect to https://trisea.club
   Only 22, 80, 443 open (ufw); app/HAProxy ports bind loopback only.
```

## Why blue/green with a runtime-switched HAProxy

nginx stays a plain TLS front and always proxies to the stable local address
`127.0.0.1:3100` (HAProxy). HAProxy has both slots statically configured as
servers in backend `trisea_app` (`blue 127.0.0.1:3101`, `green 127.0.0.1:3102`)
with HTTP health checks on `/api/health`.

Every deployment runs `deploy/deploy.sh` (also installed at
`/opt/trisea/deploy.sh`):

1. Pull the new image while the active container keeps serving every request.
2. Park the idle slot in HAProxy `MAINT`, start the new container there.
3. Wait for `http://127.0.0.1:<slot>/api/health` **and** the SSR home page (60 s gate).
4. Set the new slot `READY` in HAProxy via the admin socket (`socat`); wait until
   `show stat` reports it `UP` (old slot still `READY` during this step).
5. Set the old slot `DRAIN`: new connections go only to the new slot while
   in-flight requests finish on the old container.
6. After a 5 s drain window, set the old slot `MAINT`, stop + remove the old
   container, record the new `active_color`.
7. Keep the deployed image + previous image (rollback), remove older app tags
   and dangling layers.

**No nginx reload, no HAProxy restart, no published-port change, no moment
without a healthy backend.** Before step 4 any failure (pull, run, health gate,
HAProxy UP timeout) leaves the old slot fully live and untouched. During step 5
the script re-checks the new slot before removing the old container (if it went
unhealthy it re-enables the old slot and aborts). `flock` in the script and
`concurrency: production-deploy` in Actions prevent overlapping deployments.

The only mutable state (`data/leads.json` from the join form) lives on the host
at `/opt/trisea/data`, bind-mounted at `/data` into whichever slot is active, so
leads survive every deploy and rollback.

## Server layout

| Path | Purpose |
| --- | --- |
| `/opt/trisea/deploy.sh` | Zero-downtime blue/green script (source of truth: `deploy/deploy.sh`) |
| `/opt/trisea/active_color` | `blue` or `green`: the slot currently serving traffic |
| `/opt/trisea/data/leads.json` | Persisted join-form leads (uid 1001, gitignored) |
| `/opt/trisea/app.env` | Optional runtime env (`TRISEA_LEADS_WEBHOOK`, `BLOG_AGENT_TRIGGER_TOKEN`, `GITHUB_BLOG_DISPATCH_TOKEN`, `GITHUB_BLOG_REPO`), chmod 600 |
| `/etc/nginx/sites-available/trisea.conf` | TLS reverse proxy (source: `deploy/nginx/trisea.conf`) |
| `/etc/haproxy/haproxy.cfg` | Loopback blue/green proxy + admin socket (source: `deploy/haproxy/haproxy.cfg`) |
| `/run/haproxy/admin.sock` | HAProxy Runtime API socket used by `deploy.sh` |
| `/etc/letsencrypt/live/trisea.club/` | Let's Encrypt certificate (auto-renewed by `certbot.timer`) |
| `/var/www/certbot` | ACME webroot |

## DNS & email (GoDaddy)

`trisea.club` is registered at GoDaddy and uses its nameservers `ns21.domaincontrol.com` /
`ns22.domaincontrol.com`.

### Website records (required)

| Type | Name | Value | TTL | Purpose |
| --- | --- | --- | --- | --- |
| A | `@` | `45.196.196.10` | 600 s | Apex → nginx on the VPS |
| CNAME | `www` | `trisea.club` | 1 hour | `www` → apex; nginx redirects `www` → `https://trisea.club` |

Keep the GoDaddy NS records as they are. No AAAA record is set, so IPv4 is used (IPv6-only
networks reach it via NAT64/DNS64).

### Email records (GoDaddy Email & Office, verified live; keep all of them)

| Type | Name | Value | Purpose |
| --- | --- | --- | --- |
| MX | `@` | `smtp.secureserver.net` (priority 0), `mailstore1.secureserver.net` (priority 10) | Routes inbound mail for `deju@trisea.club` to GoDaddy |
| TXT | `@` | `v=spf1 include:secureserver.net -all` | SPF (only GoDaddy servers may send as the domain) |
| TXT | `_dmarc` | `v=DMARC1; p=quarantine; adkim=r; aspf=r; rua=mailto:dmarc_rua@onsecureserver.net;` | DMARC quarantine policy |
| CNAME | `email` | `email.secureserver.net` | GoDaddy webmail hostname |
| CNAME | `secureserver1._domainkey` | `s1.dkim.trisea_club.473.onsecureserver.net` | DKIM selector 1 (target publishes the DKIM key) |
| CNAME | `secureserver2._domainkey` | `s2.dkim.trisea_club.473.onsecureserver.net` | DKIM selector 2 |
| CNAME | `_domainconnect` | `_domainconnect.gd.domaincontrol.com` | GoDaddy Domain Connect |

The website itself only needs the **A @** and **CNAME www** records. All other records are for
GoDaddy email/domain services. Do not delete them or mail for `deju@trisea.club` stops
routing. DNS routes mail to GoDaddy; the actual mailbox / forwarding for `deju@trisea.club`
must exist in the GoDaddy Email & Office panel. Contact details `deju@trisea.club` /
WhatsApp `+91 94881 70103` are configured in `lib/content.ts`.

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
- Host key pinned in repo secret `SSH_KNOWN_HOSTS`.
- Root password login via the hosting panel remains enabled as a fallback;
  consider disabling `PasswordAuthentication` once all operators use keys (and
  changing the panel password, since it was shared in chat).

## GitHub Actions pipelines

Workflows live in `.github/workflows/`:

| Workflow | Trigger | What it does |
| --- | --- | --- |
| `ci.yml` | PRs, pushes to non-`main` branches, manual | `npm ci` → `tsc --noEmit` → `next build` → boot production server → smoke-test `/api/health`, `/`, `robots.txt`, `sitemap.xml`, `/api/join` (valid + invalid) |
| `deploy.yml` | Push to `main`, manual (`workflow_dispatch`) | **build job:** typecheck → Docker Buildx → push `ghcr.io/benitojd/trisea-club:sha-<full-sha>` + `:latest` (GHA layer cache). **deploy job:** install SSH key/host key → pass the job's short-lived `GITHUB_TOKEN` to the VPS to `docker login ghcr.io` for the deploy only → stream `deploy/deploy.sh <image>` over SSH (blue/green HAProxy switch) → verify `https://trisea.club` health, homepage, HTTP→HTTPS and www redirects |
| `blog-agent.yml` | Schedule (00:17 and 12:17 UTC), manual (`workflow_dispatch`), `repository_dispatch` (`blog-agent`) | Runs `npm run typecheck`, `npm test` and the Journal editorial agent; if a post is created, commits `content/blog` and `public/blog` to `main` as `trisea-blog-agent`, then requests `deploy.yml` for `main`. Scheduled runs skip cleanly until `BLOG_AGENT_LLM_API_KEY` is configured. See the root README for agent secrets, variables and HTTP trigger setup |

`deploy.yml` uses `concurrency: production-deploy` (no cancel-in-progress), so
two pushes queue instead of racing. `deploy.sh` also holds a `flock`, making
concurrent or manual deployments safe.

### Required repository secrets

| Secret | Value |
| --- | --- |
| `SSH_PRIVATE_KEY` | Private key `~/.ssh/trisea_deploy` (OpenSSH/PEM format) |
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

Optional Journal agent configuration (not required for normal deploys):

```bash
gh secret set BLOG_AGENT_LLM_API_KEY --repo BenitoJD/Trease   # enables live scheduled/agent posts
gh secret set PEXELS_API_KEY --repo BenitoJD/Trease           # optional extra image source
gh variable set BLOG_AGENT_PROVIDER --repo BenitoJD/Trease --body 'command-code'
gh workflow run blog-agent.yml --repo BenitoJD/Trease --ref main -f slot=morning -f force=true
```

The production container copies `content/blog` and `public/blog` from the image; the blog agent
workflow commits new guides and then dispatches `deploy.yml`, so they go live through the same
blue/green swap. `POST /api/blog/agent` is an optional token-protected trigger configured in
`/opt/trisea/app.env` (`BLOG_AGENT_TRIGGER_TOKEN`, `GITHUB_BLOG_DISPATCH_TOKEN`,
`GITHUB_BLOG_REPO`).

## Manual deploys & operations

```bash
# Trigger a production workflow from main without a new commit (also our zero-downtime drill)
gh workflow run deploy.yml --repo BenitoJD/Trease --ref main
gh run list --repo BenitoJD/Trease --workflow deploy.yml --limit 5
gh run watch --repo BenitoJD/Trease <run-id>

# Deploy a specific image straight from the VPS
ssh trisea 'docker login ghcr.io -u BenitoJD --password-stdin <<< "<token>" && /opt/trisea/deploy.sh ghcr.io/benitojd/trisea-club:latest'

# Or stream the repo script over SSH (what the workflow does)
ssh trisea 'bash -s -- ghcr.io/benitojd/trisea-club:latest' < deploy/deploy.sh

# Status
ssh trisea 'cat /opt/trisea/active_color; docker ps --format "table {{.Names}}\t{{.Image}}\t{{.Status}}\t{{.Ports}}"; printf "show stat\n" | socat - UNIX-CONNECT:/run/haproxy/admin.sock | awk -F, "\$1==\"trisea_app\" {print \$2, \$18}"; curl -s https://trisea.club/api/health'

# Logs of the active slot
ssh trisea 'docker logs --tail 100 trisea-$(cat /opt/trisea/active_color)'
tail -f /var/log/nginx/trisea.access.log /var/log/nginx/trisea.error.log   # on the VPS

# Leads captured by the form (stored on the VPS, survives redeploys)
ssh trisea 'cat /opt/trisea/data/leads.json'
```

### Rollback

Every main commit pushes an immutable `:sha-<full-40-char-sha>` image (plus
`:latest`). To roll back, deploy the last good image tag. It's another
zero-downtime blue/green swap:

```bash
ssh trisea 'bash -s -- ghcr.io/benitojd/trisea-club:sha-<good-sha>' < deploy/deploy.sh
```

(or re-run `deploy.yml` on the last good commit via `workflow_dispatch`). Ensure
the server is logged in to GHCR for a private package, or make the GHCR package
public for anonymous pulls.

### What happens if the new version is broken?

1. `docker pull` / `docker run` fails → script exits; old slot still serving.
2. Health gate fails (container crashed or `/api/health` / home page not 200
   within 60 s) → new container removed, HAProxy slot stays `MAINT`, old slot
   untouched and live.
3. HAProxy never marks the new slot `UP` → same rollback, old slot untouched.
4. New slot turns unhealthy during the drain window → old slot is put back to
   `READY`, new container removed, deploy aborts with old slot live.

## Fresh-server bootstrap (already completed on this VPS)

For reference if the server is ever rebuilt:

```bash
# 1) Base packages
apt-get update && apt-get install -y docker.io nginx haproxy socat certbot python3-certbot-nginx curl ufw

# 2) Firewall
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw --force enable

# 3) Directories + runtime env placeholder
mkdir -p /opt/trisea/data /var/www/certbot
chown -R 1001:1001 /opt/trisea/data        # container runs as uid 1001 (nextjs)
printf '# TRISEA_LEADS_WEBHOOK=\n' > /opt/trisea/app.env && chmod 600 /opt/trisea/app.env

# 4) DNS: trisea.club and www.trisea.club must already point at the VPS IP.
# 5) HTTP-only bootstrap vhost + Let's Encrypt certificate (webroot + nginx reload hook)
cp deploy/nginx/bootstrap.conf /etc/nginx/sites-available/trisea.conf
ln -sf /etc/nginx/sites-available/trisea.conf /etc/nginx/sites-enabled/trisea.conf
rm -f /etc/nginx/sites-enabled/default && nginx -t && systemctl reload nginx
certbot certonly --webroot -w /var/www/certbot -d trisea.club -d www.trisea.club \
  --non-interactive --agree-tos -m deju@trisea.club --deploy-hook "systemctl reload nginx"

# 6) TLS vhost -> HAProxy, HAProxy blue/green backend, deploy script
cp deploy/nginx/trisea.conf /etc/nginx/sites-available/trisea.conf
cp deploy/haproxy/haproxy.cfg /etc/haproxy/haproxy.cfg
haproxy -c -f /etc/haproxy/haproxy.cfg && systemctl enable --now haproxy
nginx -t && systemctl reload nginx
install -m 755 deploy/deploy.sh /opt/trisea/deploy.sh

# 7) Push to main (or trigger deploy.yml): the workflow builds the image on GHCR,
#    then deploy.sh starts the blue slot on 3101, health-checks it, marks it READY
#    in HAProxy and makes the site live. Both slots start UP/DOWN via health checks.
```

Certificate renewal is handled by `certbot.timer` (enabled + active), with the
nginx reload deploy hook; verify with `certbot renew --dry-run` on the server.

## Runtime notes

- Container image: `node:24-bookworm-slim` multi-stage build → Next.js
  `output: "standalone"` (`server.js`), non-root uid 1001, Docker `HEALTHCHECK`
  against `/api/health`.
- Slots bind `127.0.0.1:3101` / `127.0.0.1:3102` → container `:3000`; HAProxy
  listens `127.0.0.1:3100`; nginx terminates TLS on 443 and proxies to 3100.
  Docker ports are loopback-only; only 22/80/443 are reachable externally.
- Env: `DATA_DIR=/data` (bind mount from `/opt/trisea/data`), `NODE_ENV=production`.
  Add `TRISEA_LEADS_WEBHOOK` to `/opt/trisea/app.env` if you prefer forwarding
  leads to a webhook/Zapier/Make endpoint instead of the local JSON file.
- Logs: Docker json-file capped at 10 MB × 3 per slot; nginx access/error logs in
  `/var/log/nginx/trisea.*.log`; HAProxy logs via syslog (`journalctl -u haproxy`).
- Static assets (`/_next/static/*`) get `Cache-Control: public, max-age=31536000,
  immutable` (content-hashed by Next); Next's image optimizer responses are
  passed through with Next's cache headers.
- `:latest` and `:sha-<40-char-sha>` tags are pushed for every main commit.
  Actions always deploys the immutable SHA tag. On the VPS the current and
  previous app images are kept for rollback; older tags/dangling layers are pruned
  after each deploy.
- Zero-downtime drill: run a continuous HTTP monitor against `https://trisea.club`
  & `/api/health`, trigger `workflow_dispatch` on `deploy.yml`, confirm the active
  slot flips (blue ↔ green) and the monitor records 0 failed requests.
