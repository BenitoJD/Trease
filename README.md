# Trisea Club — [trisea.club](https://trisea.club)

Marketing website for **Trisea Club**, a 10m air rifle and 10m air pistol shooting club.
Built as a single **Next.js monolith** (App Router): server-rendered React frontend plus
route handlers in one codebase, no external services required to run.

The layout follows the Rallyo Club reference UI/UX end to end (hero + notch, scroll-reveal
sections, sliders, tabs, carousels, share, floating dock, mobile menu, footer join form) with
Trisea Club branding, shooting-specific copy and real photography of **Indian** air rifle /
air pistol athletes and Indian club coaches.

**Production:** <https://trisea.club> — runs on the manageserver VPS (`45.196.196.10`) behind
nginx (TLS via Let's Encrypt) → HAProxy → blue/green Docker slots, deployed by GitHub Actions
with runtime-switched zero-downtime releases. Runbook: [deploy/README.md](./deploy/README.md).

---

## What's included

- **Home page (`/`)** — hero, club intro + facility slider, programs (tabs + 5-image gallery +
  refer-a-friend share), facilities carousel, experience / aim section, membership plans, team
  carousel, footer with join form and legal links.
- **Working site search** — desktop dropdown panel and mobile search sheet over a local index
  of sections, programs, facilities, plans and coaches.
- **Program tabs that work** — Competition / Training / Friendly match switch the program
  card copy; arrows cycle five gallery photos with a live counter.
- **Share button** — Web Share API when available, with a clipboard fallback + "Link copied"
  feedback.
- **Join / booking form (`POST /api/join`)** — client + server validation, honeypot, per-IP
  rate limit, and persistence (local JSON file or optional webhook). Clicking a membership
  plan's arrow records the selected plan as `interest` before the form is submitted.
- **Scroll choreography** — opening hero animation, IntersectionObserver reveal-on-scroll,
  smooth in-page anchors, floating "Book Now" dock that hides at the footer, and full
  `prefers-reduced-motion` support.
- **Responsive across devices** — fluid 1440-unit scale on desktop, dedicated tablet
  (768–1023px), phone and narrow-phone layouts, plus landscape-phone and short-tablet
  adaptations, a capped landscape hero on tall/4K desktops and a centred max-width column on
  ultra-wide screens. Verified from **240px to 3840px** viewports (Galaxy Fold 280, 320–430px
  phones, 568×320/667×375/844×390 landscape, iPad portrait/landscape, 1024–1920 laptops, 2560
  and 3440 ultrawide, 4K) with no horizontal overflow, no overlapping copy/controls and no
  console errors.
- **SEO & metadata** — title/description/OG/Twitter cards, canonical, `SportsClub` JSON-LD,
  `sitemap.xml`, `robots.txt`, SVG favicon (`app/icon.svg`).
- **Extra routes** — `/privacy`, `/terms`, `/api/health` (JSON health check), custom 404 page.
- **Docker + zero-downtime delivery** — multi-stage `Dockerfile` (Next `standalone`, non-root
  uid 1001, container healthcheck), nginx TLS reverse proxy, HAProxy runtime-switched
  blue/green slots (`deploy/deploy.sh`: pull → start idle slot in MAINT → health gate →
  HAProxy READY/UP → DRAIN old → remove old; no nginx reload, no proxy restart), and GitHub
  Actions pipelines for CI and production deploys to GHCR → VPS.
- **Accessibility** — semantic landmarks, labelled controls, `aria-expanded`/`aria-live`
  states, keyboard Escape to close menu/search, focus-visible rings, alt text for photos.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5.9 |
| Styling | Hand-written CSS (`.rl-*` design system in `app/globals.css`), self-hosted Inter variable font |
| Images | Local optimised JPEGs in `public/media/`, served through `next/image` |
| Backend | Next.js route handlers `app/api/join/route.ts` + `app/api/health/route.ts` (Node runtime), host-mounted JSON store or webhook |
| Delivery | Multi-stage `Dockerfile` (`node:24-bookworm-slim` → `output: "standalone"`), image pushed to `ghcr.io/benitojd/trisea-club` by GitHub Actions |
| Hosting | manageserver VPS (`vm443531336`, Ubuntu 24.04, 1 vCPU / 1 GB): nginx + Let's Encrypt → HAProxy `127.0.0.1:3100` → two Docker slots on `127.0.0.1:3101/3102` |
| CI/CD | GitHub Actions: `ci.yml` (PR verify + smoke tests), `deploy.yml` (build/push image → SSH blue/green deploy → production checks) |
| Tooling | `next dev`, `next build`, `next start`, `tsc --noEmit` — no UI/CDN dependencies |

## Getting started

Requires Node.js 20.9+ (built and tested on Node 24).

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build:

```bash
npm run build
npm start          # http://localhost:3000
npm run typecheck  # tsc --noEmit
```

## Project structure

```
app/
  layout.tsx           Metadata, viewport, <html>/<body> shell, rl-js bootstrap script
  page.tsx             Home page (server) + SportsClub JSON-LD
  globals.css          Fonts, minimal reset, complete .rl-* design system, search/legal styles
  api/join/route.ts    POST /api/join — validation, rate limit, lead persistence
  api/health/route.ts  GET /api/health — container + zero-downtime deploy health gate
  privacy/page.tsx     Privacy Policy
  terms/page.tsx       Terms of Use
  not-found.tsx        404 page
  robots.ts            /robots.txt
  sitemap.ts           /sitemap.xml
  icon.svg             Favicon / app icon (crosshair mark)
components/
  Home.tsx             Hero, nav, menus, search, effects (reveal, dock, smooth anchors), all sections
  IntroSlider.tsx      Facility image slider
  Programs.tsx         Program tabs + gallery + refer box
  TrackArrows.tsx      Horizontal track prev/next controls
  Arrows.tsx           Shared prev/next arrow group
  ShareButton.tsx      Web Share API + clipboard fallback
  JoinForm.tsx         Footer join form -> POST /api/join
  LegalPage.tsx        Shared shell for /privacy and /terms
  icons.tsx            Inline SVG icon set + club mark
lib/
  content.ts           ALL site copy, image paths, links, plans, coaches, footer data
  search.ts            Search index and query scoring
  leads.ts             Lead storage (webhook or local JSON)
  scroll.ts            Smooth anchor scrolling + history update
public/
  media/               29 optimised photographs (see CREDITS.md)
  fonts/               Inter latin + latin-ext variable woff2 subsets
data/                  Local leads store runtime directory (leads.json is gitignored)
Dockerfile             Multi-stage production image (Next standalone, non-root, HEALTHCHECK)
.dockerignore          Keeps node_modules/.next/.git/deploy docs out of the image build
deploy/
  deploy.sh            Blue/green zero-downtime deploy script (also installed at /opt/trisea/deploy.sh)
  haproxy/haproxy.cfg  Blue/green backend + admin socket at /run/haproxy/admin.sock
  nginx/trisea.conf    Production TLS reverse-proxy vhost (trisea.club + www → apex, proxies to HAProxy :3100)
  nginx/bootstrap.conf HTTP-only vhost used once for the ACME challenge
  README.md            Full production runbook: architecture, SSH, secrets, rollback, bootstrap
.github/workflows/
  ci.yml               PR/branch pipeline: typecheck + build + production-server smoke tests
  deploy.yml           main pipeline: Docker build/push to GHCR → SSH deploy → verify production
CREDITS.md             Per-file photo/font credits and licences
```

## Content & configuration

Everything editable lives in **`lib/content.ts`**:

- brand name/email, hero copy and lane-card actions
- nav links, intro cards/slides, program copy + gallery paths
- facilities, aim/experience text, membership plans (titles, prices, badges, images)
- coaches (names, roles, photos), footer link columns, social URLs, form labels/messages

Images live in `public/media/`; replace a file with the same name or update the path in
`lib/content.ts`. Contact details are configured in `site`: **email `deju@trisea.club`** and
**WhatsApp / phone `+91 94881 70103`** — used by the hero lane-card actions, the footer
“Prefer to talk?” block, the join-form error hint, privacy/terms pages, site search and
JSON-LD (`telephone` + `contactPoint`). Social links, coach identities and membership prices
remain **placeholders** to confirm with the club; no street address is shown, matching the
reference layout.

### Environment variables (optional)

Copy `.env.example` to `.env.local` if you need either option:

| Variable | Purpose |
| --- | --- |
| `DATA_DIR` | Directory for `leads.json` (defaults to `./data`; falls back to the OS temp dir when not writable) |
| `TRISEA_LEADS_WEBHOOK` | If set, each lead is POSTed as JSON to this URL instead of writing a file — recommended on serverless hosts so leads are durable |

### Join API

`POST /api/join` accepts JSON:

```json
{ "email": "member@example.com", "interest": "Adult Club Membership", "source": "website", "website": "" }
```

- `website` is a honeypot: if filled, the request returns success but stores nothing.
- Responses: `200 { ok: true, message: "WELCOME TO TRISEA" }`, `400` invalid email/body,
  `429` after 6 requests per IP in 10 minutes, `500` storage failure.
- Leads are stored in `data/leads.json` as `{ id, email, interest, source, createdAt }`
  (serialised writes, atomic rename) — only readable by club operators with server access.
- In production the container mounts the host directory `/opt/trisea/data` at `/data`
  (`DATA_DIR=/data`), so leads survive every blue/green swap and rollback.
- On serverless platforms (e.g. Vercel) the local filesystem is read-only/ephemeral: set
  `TRISEA_LEADS_WEBHOOK` (Zapier/Make/Formspree/own endpoint) or swap `lib/leads.ts` for a
  database/KV. On the VPS the JSON file persists as-is; you can also add
  `TRISEA_LEADS_WEBHOOK` to `/opt/trisea/app.env` to forward leads elsewhere.

## Deployment (production)

Production is the manageserver VPS (`45.196.196.10`) — DNS for `trisea.club` and
`www.trisea.club` points there. Full runbook: **[deploy/README.md](./deploy/README.md)**.

```
Client ──443──▶ nginx (TLS, HTTP/2, gzip, HSTS) ──▶ HAProxy 127.0.0.1:3100
                                                      ├─▶ blue  127.0.0.1:3101  (Docker, Next standalone)
                                                      └─▶ green 127.0.0.1:3102  (Docker, Next standalone)
                                                             └─ /data ← bind mount /opt/trisea/data (leads.json)

GitHub main push
   └─▶ Actions deploy.yml
         ├─ build job: npm ci → tsc → docker buildx (Dockerfile, Next standalone)
         │             push ghcr.io/benitojd/trisea-club:sha-<full-sha> + :latest
         └─ deploy job: SSH → docker login ghcr.io (job token only) → deploy/deploy.sh <image>
                ├─ docker pull while active slot keeps serving
                ├─ park idle slot in HAProxy MAINT, start new container there
                ├─ health gate: /api/health + SSR home page 200 (60 s)
                ├─ HAProxy: new slot READY → wait status UP → old slot DRAIN (in-flight finish)
                ├─ after 5 s drain: old slot MAINT, stop/remove old container, record active slot
                └─ verify https://trisea.club health, homepage, http→https and www→apex redirects
```

- **Zero downtime:** traffic switching uses the HAProxy Runtime API over its admin socket —
  nginx is never reloaded and HAProxy is never restarted during a deploy, so there is no
  listen-socket handoff gap. New connections go only to the verified-healthy new slot; existing
  requests finish on the old slot. Continuous monitoring during live blue↔green switches
  recorded **0 failed requests**. Before activation, any failure (pull/start/health/UP) leaves
  the old slot serving; if the new slot fails during drain the old slot is re-enabled.
  `flock` + Actions `concurrency` prevent overlapping deploys.
- **TLS:** Let's Encrypt certificate for `trisea.club` + `www.trisea.club` via certbot webroot;
  `certbot.timer` renews automatically and reloads nginx via deploy hook. HTTP redirects to
  `https://trisea.club`, `www` redirects to apex. `/api/health` and all pages verified on HTTPS.
- **HTTP/2, gzip, HSTS + security headers, immutable caching** for `/_next/static/*` configured
  in `deploy/nginx/trisea.conf`; only ports 22/80/443 are open (ufw); app/HAProxy ports bind
  loopback only.
- **Leads:** `/opt/trisea/data/leads.json` on the host, bind-mounted at `/data` in whichever
  slot is active (uid 1001 writable) — survives redeploys and rollbacks.
- **Image:** `ghcr.io/benitojd/trisea-club` (tags `:latest` and `:sha-<40-char-sha>`), built by
  Actions; base `node:24-bookworm-slim`, runs `node server.js` as non-root, Docker
  `HEALTHCHECK` on `/api/health`.
- **Rollback:** deploy the previous immutable image tag through `deploy/deploy.sh` (or re-run
  `deploy.yml` on the last good commit) — also a zero-downtime blue/green swap.
- **SSH:** dedicated ed25519 key `~/.ssh/trisea_deploy` installed on the VPS for
  `ssh trisea` / `ssh trisea-prod`; the same key is repo secret `SSH_PRIVATE_KEY` and the host
  key is pinned in `SSH_KNOWN_HOSTS`. Secrets: `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`,
  `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PORT`. ufw allows only OpenSSH + Nginx Full.
- **Vercel alternative:** the same repo also builds and runs on Vercel/any Node host
  (`npm run build && npm start`); set `TRISEA_LEADS_WEBHOOK` there because the filesystem is
  ephemeral. Production for trisea.club is the VPS.

## Quality checks performed

- `npx tsc --noEmit` clean; `npm run build` clean (static home/privacy/terms/404 + dynamic API
  routes). Standalone output (`.next/standalone/server.js`) produced for the Docker image.
- Responsive layout audit at 42 viewports (240→3840px) for document overflow and off-screen
  elements, hero overlap checks at 46 viewports, and component collision measurements at
  240/260/280/300/320/340/350/359/360/375/390/400px.
- Automated browser checks at 1440px and 390px: intro slider, program tabs, gallery arrows and
  counter wrap, share button (Web Share / clipboard fallback / abort), dock show-hide, desktop
  search filter + navigation + empty state, mobile menu, mobile search, track arrows, Escape to
  close, plan → interest → form submit success, invalid email blocked, all reveal elements
  observed, `/privacy`, `/terms`, 404, `sitemap.xml`, `robots.txt`.
- API checks: valid lead stored, invalid email `400`, honeypot returns `200` without storing,
  `/api/health` returns `{ ok: true }`.
- Live production checks on `https://trisea.club`: TLS redirects (HTTP→HTTPS, www→apex),
  security headers, SSR page + images/fonts, join form saving to `/opt/trisea/data/leads.json`,
  and a zero-downtime blue/green redeploy with continuous request monitoring.
- Visual screenshots compared against the Rallyo reference at desktop, tablet and mobile.

## Image credits & licences

See **[CREDITS.md](./CREDITS.md)**. Summary:

- **Indian 10m air rifle & 10m air pistol athletes** — official Government of India /
  Press Information Bureau photographs (GODL-India) from the 2010 Commonwealth Games, 2016
  South Asian Games and national events (Gurpreet Singh in action, Bindra & Narang, Gagan
  Narang & Chain Singh, Saurabh Chaudhary, Pooja Ghatkar, Anjum Moudgil, Apurvi Chandela &
  Elizabeth Koshy, Gurpreet & Omkar) through Wikimedia Commons.
- Additional Indian athlete photos from Wikimedia Commons: Elavenil Valarivan and Priyanshu
  Pandey (CC BY-SA 4.0), Nihal at the Paris 2024 Paralympics (CC BY-SA 4.0), Arnab Sharar
  (CC0) and Ramita Jindal at Paris 2024 (U.S. Army, public domain). Files are cropped /
  colour-graded / duotoned for the design; CC BY-SA adaptations remain CC BY-SA 4.0.
- Indian coach and community portraits from **Pexels** (Atul Choudhary, Kindel Media,
  Lisa and everlast jorney, JS Shariff, Dream_ maKkerzz, Anil Sharma, Ravinder Ravi, Sagar
  Ahire) under the Pexels License.
- **Inter** font by Rasmus Andersson / The Inter Project Authors — SIL OFL 1.1.
- Code in this repository is MIT licensed (see [LICENSE](./LICENSE)); third-party assets keep
  their own licences.

## Acknowledgements

Layout, motion and interaction patterns are modelled on the Rallyo Club reference site
(<https://rallyo-ebon.vercel.app/>). All Trisea Club branding, copy, photography and code in
this repository are original to this project.
