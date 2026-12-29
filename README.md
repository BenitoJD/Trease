# Trisea Club: [trisea.club](https://trisea.club)

Marketing website and editorial journal for **Trisea Club**, a 10m air rifle and 10m air pistol
shooting club. Built as a single **Next.js monolith** (App Router): server-rendered React
frontend, route handlers and Git-backed journal content in one codebase, with no external
services required to run the site.

The marketing layout follows the Rallyo Club reference UI/UX end to end (hero + notch,
scroll-reveal sections, sliders, tabs, carousels, share, floating dock, mobile menu, footer
join form) with Trisea Club branding, shooting-specific copy and real photography of **Indian**
air rifle / air pistol athletes and Indian club coaches. The **Trisea Journal** at `/blog`
adds a complete editorial blog and an agent pipeline that researches shooting topics, writes
plain-English guides, searches openly licensed free images and logs every run.

**Production:** <https://trisea.club> runs on the manageserver VPS (`45.196.196.10`) behind
nginx (TLS via Let's Encrypt) → HAProxy → blue/green Docker slots, deployed by GitHub Actions
with runtime-switched zero-downtime releases. Runbook: [deploy/README.md](./deploy/README.md).

## What's included

### Marketing site

- **Home page (`/`)** with hero, club intro and facility slider, programs (tabs, 5-image
  gallery, refer-a-friend share), facilities carousel, experience and aim section, membership
  plans, team carousel, footer with join form and legal links.
- **Working site search** with a desktop dropdown panel and mobile search sheet over a local
  index of sections, programs, facilities, plans, coaches and the Journal.
- **Program tabs that work**: Competition, Training and Friendly match switch the program card
  copy; arrows cycle five gallery photos with a live counter.
- **Share button** using the Web Share API when available, with a clipboard fallback and
  "Link copied" feedback.
- **Join / booking form (`POST /api/join`)** with client and server validation, honeypot,
  per-IP rate limit and persistence (local JSON file or optional webhook). Clicking a
  membership plan's arrow records the selected plan as `interest` before submission.
- **Scroll choreography** with opening hero animation, IntersectionObserver reveal-on-scroll,
  smooth in-page anchors, floating "Book Now" dock that hides at the footer and full
  `prefers-reduced-motion` support.
- **Responsive across devices**: fluid 1440-unit scale on desktop, dedicated tablet
  (768-1023px), phone and narrow-phone layouts, landscape-phone and short-tablet
  adaptations, a capped landscape hero on tall/4K desktops and a centred max-width column on
  ultra-wide screens. Verified from **240px to 3840px** viewports (Galaxy Fold 280, 320-430px
  phones, 568×320 / 667×375 / 844×390 landscape, iPad portrait/landscape, 1024-1920 laptops,
  2560 and 3440 ultrawide, 4K) with no horizontal overflow, no overlapping copy or controls
  and no console errors.
- **SEO and metadata**: title, description, OG and Twitter cards, canonical, `SportsClub`
  JSON-LD, `sitemap.xml`, `robots.txt` and SVG favicon (`app/icon.svg`).
- **Extra routes**: `/privacy`, `/terms`, `/api/health` (JSON health check), custom 404 page.
- **Docker and zero-downtime delivery**: multi-stage `Dockerfile` (Next `standalone`,
  non-root uid 1001, container healthcheck), nginx TLS reverse proxy, HAProxy runtime-switched
  blue/green slots and GitHub Actions pipelines for CI and production deploys.
- **Accessibility**: semantic landmarks, labelled controls, `aria-expanded` / `aria-live`
  states, keyboard Escape to close menu and search, focus-visible rings and alt text for
  photos.

### Trisea Journal (`/blog`)

- **Journal index (`/blog`)** with a hero, featured guide, topic chips, search, latest guides,
  2-column card grid, pagination, Journal CTA and an editorial sidebar (search, topics with
  counts, latest guides, club promo and photo-credit note).
- **Guide pages (`/blog/[slug]`)** with breadcrumbs, byline, credited hero image, quick answer,
  key takeaways, linked table of contents, structured blocks (paragraphs, headings, lists,
  callouts, pull quotes, inline image with credit, inline CTA banner), reference list, share
  buttons (WhatsApp, native share / copy link), next-step links and related guides.
- **Topic archives (`/blog/category/[slug]`)** for Beginners, Training, Gear & Equipment,
  Competition and Juniors & Parents, plus server-side journal search (`/blog?q=...`) and
  pagination.
- **Syndication and discovery**: `/blog/rss.xml`, blog post and category entries in
  `/sitemap.xml`, `Blog`, `BlogPosting`, `CollectionPage` and `BreadcrumbList` JSON-LD, full
  OpenGraph/Twitter article metadata.
- **Six launch guides** already published with written copy, official ISSF/NRAI references and
  credited free images (`public/blog/`).
- **Editorial agent** (`lib/blog/agent/`): live Google News RSS / extra RSS research, topic
  planning, JSON-schema-validated article writing, editorial quality checks, plain-English
  style rules, a hard no-dash guard, duplicate-by-slot protection, a cross-process file lock,
  open-image search (Wikimedia Commons and Openverse keyless by default, optional Pexels) with
  orientation/size/relevance/unwanted-scene filters, duplicate checks by source URL and
  content hash, sharp processing to local JPEGs, credit metadata, atomic JSON persistence and a
  run log (`content/blog/runs.json`).
- **Automation**: `npm run blog:agent` CLI (mock mode included), `.github/workflows/blog-agent.yml`
  scheduled twice daily (morning and evening IST) plus manual / `repository_dispatch`
  triggers, and `POST /api/blog/agent` for a token-protected HTTP trigger that dispatches the
  workflow. The workflow commits the new post and images to `main`, then requests the normal
  production deploy.
- **Every image has credit and licence metadata** stored per post, shown below the photo on
  the page and collected in `content/blog/images.json`.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5.9 |
| Styling | Hand-written CSS: `.rl-*` design system for the marketing site in `app/globals.css`, `.rlb*` Journal system in `app/blog/blog.css`, self-hosted Inter variable font |
| Images | Local optimised JPEGs in `public/media/` and `public/blog/`, served through `next/image`; agent downloads use sharp |
| Backend | Next.js route handlers (`app/api/join`, `app/api/health`, `app/api/blog/agent`, `app/blog/rss.xml`), Node runtime, host-mounted JSON store or webhook |
| Journal content | Git-backed JSON in `content/blog/` (`posts/`, `categories.json`, `authors.json`, `images.json`, `runs.json`) read at runtime; generated posts are committed by the agent workflow |
| Agent | OpenAI-compatible chat completions client (Command Code, OpenCode Go or any compatible endpoint), zod schemas, RSS research, Openverse / Wikimedia Commons / optional Pexels image search, sharp, tsx CLI |
| Tests | `node:test` via `tsx --test`: format, schemas, licences, image parsers and service, RSS research, store, mock pipeline, lock and failure paths |
| Delivery | Multi-stage `Dockerfile` (`node:24-bookworm-slim` → `output: "standalone"`), image pushed to `ghcr.io/benitojd/trisea-club` by GitHub Actions |
| Hosting | manageserver VPS (`vm443531336`, Ubuntu 24.04, 1 vCPU / 1 GB): nginx + Let's Encrypt → HAProxy `127.0.0.1:3100` → two Docker slots on `127.0.0.1:3101/3102` |
| CI/CD | GitHub Actions: `ci.yml` (PR verify + smoke tests), `deploy.yml` (build/push image → SSH blue/green deploy → production checks), `blog-agent.yml` (scheduled editorial agent) |
| Tooling | `next dev`, `next build`, `next start`, `tsc --noEmit`, `tsx`, `npm test`, `npm run blog:agent`, `npm run blog:seed` |

## Getting started

Requires Node.js 20.9+ (built and tested on Node 24).

```bash
npm install
npm run dev        # http://localhost:3000
```

Production build and checks:

```bash
npm run build
npm start          # http://localhost:3000
npm run typecheck  # tsc --noEmit
npm test           # node:test suite via tsx --test
```

Useful Journal commands:

```bash
npm run blog:agent -- --help
npm run blog:agent -- --mock --force --json   # local pipeline test, no keys; writes to content/blog
npm run blog:agent -- --force --slot morning  # live run using BLOG_AGENT_LLM_API_KEY
npm run blog:seed                              # idempotent launch-post seed (skips existing slugs)
```

For a throwaway local test, point `BLOG_CONTENT_DIR` and `BLOG_PUBLIC_DIR` at a temporary
directory so the mock run does not touch the committed posts.

## Project structure

```
app/
  layout.tsx                Metadata, viewport, <html>/<body> shell, rl-js bootstrap script
  page.tsx                  Home page (server) + SportsClub JSON-LD
  globals.css               Fonts, reset, .rl-* marketing design system, search/legal styles
  api/join/route.ts         POST /api/join: validation, rate limit, lead persistence
  api/health/route.ts       GET /api/health: container + zero-downtime deploy health gate
  api/blog/agent/route.ts   POST /api/blog/agent: token-protected GitHub repository_dispatch trigger
  blog/layout.tsx           Journal shell (header, footer, blog.css)
  blog/page.tsx             /blog index: featured guide, search, topic chips, pagination, JSON-LD
  blog/[slug]/page.tsx      Guide page: answer, takeaways, TOC, blocks, sources, related, JSON-LD
  blog/category/[slug]/page.tsx  Topic archive with metadata and JSON-LD
  blog/rss.xml/route.ts     RSS 2.0 feed for published guides
  blog/not-found.tsx        Journal 404 page
  blog/blog.css             .rlb* Journal design system and responsive rules
  privacy/page.tsx          Privacy Policy
  terms/page.tsx            Terms of Use
  not-found.tsx             404 page
  robots.ts                 /robots.txt
  sitemap.ts                /sitemap.xml (home, legal, Journal, topic archives and guides)
  icon.svg                  Favicon / app icon (crosshair mark)
components/
  Home.tsx                  Hero, nav, menus, search, effects, all marketing sections
  JoinForm.tsx              Footer join form -> POST /api/join
  blog/BlogHeader.tsx       Journal header with active Journal pill and mobile menu
  blog/BlogFooter.tsx       Journal footer with explore, topics, social and contact columns
  blog/BlogArchive.tsx      Shared index / category / search archive view
  blog/PostCard.tsx         Feature overlay card and grid card
  blog/BlogSidebar.tsx      Search, topics, latest guides, promo and credit cards
  blog/SharePost.tsx        WhatsApp + native share / clipboard button
content/blog/
  categories.json           5 Journal topics
  authors.json              Editorial bylines
  posts/*.json              Published guides (one JSON file per slug)
  images.json               Used image records: credit, source, licence, hash, role, post slug
  runs.json                 Agent run log (success and failed runs, capped at 200)
lib/
  content.ts                Marketing site copy, image paths, links, plans, coaches, footer
  search.ts                 Local site search index and scoring
  leads.ts                  Lead storage (webhook or local JSON)
  blog/types.ts             Journal data types
  blog/format.ts            Dash sanitising, slugs, dates, reading time, plain-text helpers
  blog/store.ts             Runtime JSON store, atomic writes, image dedupe, locks, run log
  blog/view.ts              URL, category, query and page helpers
  blog/seeds.ts             Six launch guide fixtures with image credits and sources
  blog/agent/config.ts      Agent environment config and provider presets
  blog/agent/llm.ts         OpenAI-compatible chat completions client with retries
  blog/agent/research.ts    Google News RSS / extra RSS collector, safe HTML fetch, SSRF guard
  blog/agent/prompts.ts     Editorial system prompt and plan / article / retry prompts
  blog/agent/schema.ts      zod schemas, JSON extraction, quality checks
  blog/agent/generate.ts    Plan and write orchestration with validation retries
  blog/agent/images.ts      Openverse, Wikimedia Commons and Pexels search, filters, sharp, hashing
  blog/agent/mock.ts        Deterministic mock article and mock image generator for tests
  blog/agent/pipeline.ts    Lock, research, plan, write, images, persist, run log
scripts/
  blog-agent.ts             CLI runner (--mock, --force, --draft, --slot, --json)
  seed-blog.ts              Idempotent launch post seed through the real pipeline
tests/
  blog.test.ts              Unit and integration tests for the Journal and agent
public/
  media/                    29 optimised marketing photographs (see CREDITS.md)
  blog/<slug>/              Agent/seed hero.jpg and inline-1.jpg images with credits in JSON
  fonts/                    Inter latin + latin-ext variable woff2 subsets
data/                       Local leads store runtime directory (leads.json is gitignored)
Dockerfile                  Multi-stage production image (standalone, non-root, HEALTHCHECK, copies content/)
.github/workflows/
  ci.yml                    PR/branch pipeline: typecheck + build + production-server smoke tests
  deploy.yml                main pipeline: Docker build/push to GHCR -> SSH deploy -> verify production
  blog-agent.yml            scheduled / manual / repository_dispatch blog agent: test, run, commit, deploy
deploy/                     Blue/green scripts, HAProxy/nginx configs and production runbook
CREDITS.md                  Per-file photo/font credits and licences
```

## Marketing content and configuration

Everything editable for the marketing site lives in **`lib/content.ts`**:

- brand name/email, hero copy and lane-card actions
- nav links (including **Blog** -> `/blog`), intro cards/slides, program copy and gallery paths
- facilities, aim/experience text, membership plans (titles, prices, badges, images)
- coaches (names, roles, photos), footer link columns, social URLs, form labels/messages

Images live in `public/media/`; replace a file with the same name or update the path in
`lib/content.ts`. Contact details are configured in `site`: **email `deju@trisea.club`** and
**WhatsApp / phone `+91 94881 70103`**. They are used by the hero lane-card actions, the
footer "Prefer to talk?" block, the join-form error hint, privacy/terms pages, site search and
JSON-LD (`telephone` + `contactPoint`). Social links, coach identities and membership prices
remain **placeholders** to confirm with the club; no street address is shown, matching the
reference layout.

### Marketing environment variables (optional)

Copy `.env.example` to `.env.local` if you need either option:

| Variable | Purpose |
| --- | --- |
| `DATA_DIR` | Directory for `leads.json` (defaults to `./data`; falls back to the OS temp dir when not writable) |
| `TRISEA_LEADS_WEBHOOK` | If set, each lead is POSTed as JSON to this URL instead of writing a file. Recommended on serverless hosts so leads are durable |

### Join API

`POST /api/join` accepts JSON:

```json
{ "email": "member@example.com", "interest": "Adult Club Membership", "source": "website", "website": "" }
```

- `website` is a honeypot: if filled, the request returns success but stores nothing.
- Responses: `200 { ok: true, message: "WELCOME TO TRISEA" }`, `400` invalid email/body,
  `429` after 6 requests per IP in 10 minutes, `500` storage failure.
- Leads are stored in `data/leads.json` as `{ id, email, interest, source, createdAt }`
  (serialised writes, atomic rename), readable only by club operators with server access.
- In production the container mounts the host directory `/opt/trisea/data` at `/data`
  (`DATA_DIR=/data`), so leads survive every blue/green swap and rollback.
- On serverless platforms (e.g. Vercel) the local filesystem is read-only/ephemeral: set
  `TRISEA_LEADS_WEBHOOK` (Zapier/Make/Formspree/own endpoint) or swap `lib/leads.ts` for a
  database/KV.

## Trisea Journal content and agent

### Editing guides by hand

Posts are JSON files in `content/blog/posts/<slug>.json` with the `BlogPost` shape in
`lib/blog/types.ts`: `title`, `slug`, `excerpt`, `quickAnswer`, `keyTakeaways`, `category`,
`author`, `publishedAt`, `readTimeMinutes`, `heroImage`, `inlineImages`, ordered `blocks`,
`sources`, `seo`, `status` (`published` or `draft`), `aiGenerated`, `createdAt`. Categories and
authors live in `content/blog/categories.json` and `authors.json`. Topic archives, related
guides, search and the RSS feed read directly from these files on every request.

Every string passes through `sanitizeText` / `stripDashesFromDeep` when generated, and each
image object carries `src`, `alt`, `caption` (optional), `credit`, `creditUrl`, `license`,
`licenseUrl`, `sourceUrl`, `width` and `height`. Run `npm run typecheck && npm test` after
manual edits.

To reset the launch content, remove `content/blog/posts/*.json`, reset `images.json` and
`runs.json` to `[]`, clear `public/blog/`, then run `npm run blog:seed`. The seed is
idempotent and skips any slug that already exists.

### Running the editorial agent

The agent performs these steps for one time slot:

1. Resolves the slot (`morning` before 12:00 IST, otherwise `evening`) and skips if that slot
   already has a post or successful run unless `--force` is passed.
2. Acquires `content/blog/.agent-lock` so two local or CI runs cannot overlap.
3. Collects research signals from Google News RSS queries and optional extra RSS feeds, with
   an SSRF guard and private-host blocking.
4. Sends research and existing titles to the LLM for a JSON topic plan, then writes a
   validated article JSON (900-1400 words, H2 sections, list, callout, CTA, quick answer,
   takeaways, SEO fields and image queries).
5. Enforces editorial checks and strips en/em dashes from every string.
6. Searches open-licensed images (Openverse and Wikimedia Commons by default; Pexels when
   `PEXELS_API_KEY` is set), filters by licence, size, landscape orientation, relevance and
   unwanted military/text/hunting terms, downloads and processes a 1600×1000 hero and
   1200×800 inline JPEG with sharp, and rejects duplicate source URLs or content hashes.
7. Writes the post, images and run record atomically to `content/blog` and `public/blog`.

Run locally:

```bash
cp .env.example .env.local   # add BLOG_AGENT_LLM_API_KEY or export it in your shell
npm run blog:agent -- --slot morning --force
npm run blog:agent -- --draft --json
```

| Variable | Purpose |
| --- | --- |
| `BLOG_AGENT_LLM_API_KEY` | Required for live runs. API key for Command Code, OpenCode Go or any OpenAI-compatible endpoint |
| `BLOG_AGENT_PROVIDER` | `command-code` (default), `opencode-go` or `openai-compatible` |
| `BLOG_AGENT_LLM_MODEL` | Optional model override (defaults to `deepseek/deepseek-v4.1-flash` for Command Code or `deepseek-v4.1-flash` for OpenCode Go) |
| `BLOG_AGENT_LLM_BASE_URL` | Optional base URL override; `/chat/completions` is appended |
| `PEXELS_API_KEY` | Optional Pexels key; also accepted as `BLOG_AGENT_PEXELS_API_KEY` |
| `BLOG_AGENT_IMAGE_PROVIDERS` | Comma list, default `openverse,wikimedia`. Config parser puts Pexels first when its key is set |
| `BLOG_AGENT_IMAGE_LICENSES` | Allowed codes, default `cc0,pdm,by,by-sa`; non-commercial and no-derivatives licences are always rejected |
| `BLOG_AGENT_RESEARCH_QUERIES` | Comma list of Google News RSS queries (defaults cover Indian 10m shooting topics) |
| `BLOG_AGENT_RSS_FEEDS` | Optional comma list of extra RSS feeds |
| `BLOG_AGENT_AUTO_PUBLISH` | `true` (default) or `false` to save drafts |
| `BLOG_AGENT_TIMEZONE` | Slot timezone, default `Asia/Kolkata` |
| `BLOG_AGENT_INLINE_IMAGES` | Inline photo count, default and maximum `1` |
| `BLOG_AGENT_IMAGE_MAX_BYTES` | Download limit, default `10000000` |
| `BLOG_AGENT_RESEARCH_TIMEOUT_MS` | Per-request research timeout, default `12000` |
| `BLOG_CONTENT_DIR` / `BLOG_PUBLIC_DIR` | Optional overrides for the `content/blog` and `public/blog` directories |

### GitHub Actions workflow and secrets

`.github/workflows/blog-agent.yml` runs two scheduled slots (00:17 UTC and 12:17 UTC, which
are 05:47 and 17:47 IST), supports **Run workflow** with `slot`, `force`, `draft` and `mock`
inputs, and accepts `repository_dispatch` events of type `blog-agent`.

1. Checks out `main`, installs Node 24, runs `typecheck` and `npm test`.
2. If `BLOG_AGENT_LLM_API_KEY` is missing, scheduled runs skip with a notice and success
   status; manual live runs fail with a clear error. Mock runs do not need a key.
3. Runs `npm run blog:agent -- --json` with the chosen flags. If the slot is already filled,
   the workflow stops without changes.
4. If a post was created, commits `content/blog` and `public/blog` as `trisea-blog-agent`
   and pushes to `main`, then requests `deploy.yml` for `main` (pushes made with the workflow
   `GITHUB_TOKEN` do not trigger other workflows automatically).
5. Writes a Markdown summary of the run to the Actions job summary.

Repository configuration for live scheduled posts:

- **Secret** `BLOG_AGENT_LLM_API_KEY`: required for live writing. Use a key for the provider
  below.
- **Secret** `PEXELS_API_KEY`: optional.
- **Variables** (optional): `BLOG_AGENT_PROVIDER`, `BLOG_AGENT_LLM_MODEL`,
  `BLOG_AGENT_LLM_BASE_URL`, `BLOG_AGENT_IMAGE_PROVIDERS`.
- Permissions are declared in the workflow: `contents: write` for the post commit and
  `actions: write` to dispatch the deploy workflow.

### HTTP trigger (`POST /api/blog/agent`)

The endpoint lets an external scheduler or admin tool request a `repository_dispatch` event
without exposing the LLM key. It returns `503` when not configured, `401` for a wrong or
missing bearer token, `202` when GitHub accepts the dispatch and `502` if GitHub fails.

Server environment variables (add to `/opt/trisea/app.env` or the host environment):

| Variable | Purpose |
| --- | --- |
| `BLOG_AGENT_TRIGGER_TOKEN` | Long random bearer token required by callers |
| `GITHUB_BLOG_DISPATCH_TOKEN` | Fine-grained GitHub token with `Actions: write` and `Contents: read` on the repository |
| `GITHUB_BLOG_REPO` | Optional repository override, default `BenitoJD/Trease` |

Example request:

```bash
curl -X POST https://trisea.club/api/blog/agent \
  -H "Authorization: Bearer $BLOG_AGENT_TRIGGER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"slot":"morning","force":false,"draft":false}'
```

### Image sourcing notes

- Wikimedia Commons and Openverse require no API key and are queried with a descriptive
  `TriseaBlogAgent/1.0` user agent.
- Pexels is used only when a key is configured and is credited under the Pexels License.
- The pipeline rejects licences outside CC0, public domain, CC BY and CC BY-SA. Every saved
  image is resized, rotated, converted to progressive JPEG and hashed with SHA-256.
- `content/blog/images.json` records `postSlug`, `role`, `src`, `alt`, `credit`, `creditUrl`,
  `license`, `licenseUrl`, `sourceUrl`, `directUrl`, `contentHash` and `addedAt`.
- Launch posts use first-party Trisea library hero images from `public/media/` plus curated
  Wikimedia Commons inline photos so the blog opens with on-brand Indian athlete photography.
  Future agent posts use the live image search pipeline.

## Deployment (production)

Production is the manageserver VPS (`45.196.196.10`); DNS for `trisea.club` and
`www.trisea.club` points there. Full runbook: **[deploy/README.md](./deploy/README.md)**.

```
Client --443--> nginx (TLS, HTTP/2, gzip, HSTS) --> HAProxy 127.0.0.1:3100
                                                      |- blue  127.0.0.1:3101  (Docker, Next standalone)
                                                      |- green 127.0.0.1:3102  (Docker, Next standalone)
                                                             |- /data <- bind mount /opt/trisea/data (leads.json)

GitHub main push (or blog-agent workflow dispatch)
   -> Actions deploy.yml
         |- build job: npm ci -> tsc -> docker buildx (Dockerfile, Next standalone, copies content/)
         |             push ghcr.io/benitojd/trisea-club:sha-<full-sha> + :latest
         |- deploy job: SSH -> docker login ghcr.io (job token only) -> deploy/deploy.sh <image>
                |- docker pull while active slot keeps serving
                |- park idle slot in HAProxy MAINT, start new container there
                |- health gate: /api/health + SSR home page 200 (60 s)
                |- HAProxy: new slot READY -> wait status UP -> old slot DRAIN (in-flight finish)
                |- after 5 s drain: old slot MAINT, stop/remove old container, record active slot
                |- verify https://trisea.club health, homepage, http->https and www->apex redirects
```

- **Zero downtime:** traffic switching uses the HAProxy Runtime API over its admin socket.
  nginx is never reloaded and HAProxy is never restarted during a deploy, so there is no
  listen-socket handoff gap. New connections go only to the verified-healthy new slot; existing
  requests finish on the old slot. Before activation, any failure (pull/start/health/UP) leaves
  the old slot serving; if the new slot fails during drain the old slot is re-enabled.
  `flock` + Actions `concurrency` prevent overlapping deploys.
- **Journal delivery:** the Docker image copies `content/` into `/app/content` and
  `public/blog/` into `/app/public/blog`, so `/blog`, guide pages, RSS and sitemap are
  rendered from the committed JSON. When the agent workflow commits a new guide and requests a
  deploy, the blue/green swap publishes the new guide plus images with zero downtime.
- **TLS:** Let's Encrypt certificate for `trisea.club` + `www.trisea.club` via certbot webroot;
  `certbot.timer` renews automatically and reloads nginx via deploy hook. HTTP redirects to
  `https://trisea.club`, `www` redirects to apex. `/api/health`, Journal pages and RSS are
  verified on HTTPS.
- **HTTP/2, gzip, HSTS + security headers, immutable caching** for `/_next/static/*` configured
  in `deploy/nginx/trisea.conf`; only ports 22/80/443 are open (ufw); app and HAProxy ports bind
  loopback only.
- **Leads:** `/opt/trisea/data/leads.json` on the host, bind-mounted at `/data` in whichever
  slot is active (uid 1001 writable), surviving redeploys and rollbacks.
- **Image:** `ghcr.io/benitojd/trisea-club` (tags `:latest` and `:sha-<40-char-sha>`), built by
  Actions; base `node:24-bookworm-slim`, runs `node server.js` as non-root, Docker
  `HEALTHCHECK` on `/api/health`.
- **Rollback:** deploy the previous immutable image tag through `deploy/deploy.sh` (or re-run
  `deploy.yml` on the last good commit), also a zero-downtime blue/green swap.
- **SSH:** dedicated ed25519 key `~/.ssh/trisea_deploy` installed on the VPS for
  `ssh trisea` / `ssh trisea-prod`; the same key is repo secret `SSH_PRIVATE_KEY` and the host
  key is pinned in `SSH_KNOWN_HOSTS`. Secrets: `SSH_PRIVATE_KEY`, `SSH_KNOWN_HOSTS`,
  `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PORT`. ufw allows only OpenSSH + Nginx Full.
- **Vercel alternative:** the same repo builds and runs on Vercel or any Node host
  (`npm run build && npm start`). Set `TRISEA_LEADS_WEBHOOK` there because the filesystem is
  ephemeral, and make sure `content/blog` and `public/blog` are deployed with the app. Production
  for trisea.club is the VPS.

## Quality checks performed

- `npx tsc --noEmit` clean, `npm test` 10/10 passing, and `npm run build` clean.
- Blog unit and integration tests cover dash sanitising, schema parsing, editorial quality
  checks, licence filtering, Openverse/Wikimedia/Pexels parsers, image download/processing and
  dedupe, RSS research and SSRF blocking, store reads/writes/atomic locking, the mock pipeline
  with hero and inline images, slot skipping, the in-progress lock, draft mode and missing-key
  lock release plus run logging.
- CLI checks with `--mock --force --json` using temporary `BLOG_CONTENT_DIR` and
  `BLOG_PUBLIC_DIR`: created a post, hero and inline JPEG, `images.json`, `runs.json` and no
  dash characters. Editorial pipeline runs created all 16 current guides: 6 launch guides plus
  a 10-guide second batch, each through schema validation, word count checks, source mapping
  and credited Wikimedia Commons image download/processing.
- Local production server and standalone server checks: `/blog` 200 with expected headings,
  16 published guides across 5 categories, pagination (3 pages at 6 guides per page), search
  results, guide pages with quick answer, takeaways, TOC, sources, JSON-LD, credits and related
  guides, `/blog/rss.xml` valid RSS, `/sitemap.xml` includes all guides, unknown guide returns
  404, `/api/blog/agent` returns 405 for GET and 401 for missing bearer token when configured
  (503 when unconfigured).
- Repo-wide scan confirms zero en dash, em dash or horizontal bar characters in tracked text
  files (code, content, JSON, CSS, workflows and docs).
- Live production checks on `https://trisea.club` after deploy: TLS redirects (HTTP→HTTPS,
  www→apex), security headers, marketing page, Journal index, guide pages, categories, RSS,
  sitemap, JSON-LD and `/api/health`.

## Image credits & licences

See **[CREDITS.md](./CREDITS.md)**. Summary:

- **Indian 10m air rifle & 10m air pistol athletes**: official Government of India / Press
  Information Bureau photographs (GODL-India) from the 2010 Commonwealth Games, 2016 South
  Asian Games and national events (Gurpreet Singh in action, Bindra & Narang, Gagan Narang &
  Chain Singh, Saurabh Chaudhary, Pooja Ghatkar, Anjum Moudgil, Apurvi Chandela & Elizabeth
  Koshy, Gurpreet & Omkar) through Wikimedia Commons.
- Additional Indian athlete photos from Wikimedia Commons: Elavenil Valarivan and Priyanshu
  Pandey (CC BY-SA 4.0), Nihal at the Paris 2024 Paralympics (CC BY-SA 4.0), Arnab Sharar
  (CC0) and Ramita Jindal at Paris 2024 (U.S. Army, public domain). Files are cropped,
  colour-graded and duotoned for the design; CC BY-SA adaptations remain CC BY-SA 4.0.
- Indian coach and community portraits from **Pexels** (Atul Choudhary, Kindel Media, Lisa
  and everlast jorney, JS Shariff, Dream_ maKkerzz, Anil Sharma, Ravinder Ravi, Sagar Ahire)
  under the Pexels License.
- **Trisea Journal photos** in `public/blog/`: reused credited Trisea images plus Wikimedia
  Commons photos by BugWarp (CC BY-SA 4.0), Martin Rulsch (CC BY-SA 4.0), U.S. Army (CC BY 2.0),
  Downunder 75 (CC BY-SA 4.0) and U.S. Army public domain finals photos of Sagen Maddalena; each
  post and `content/blog/images.json` records the exact credit and source. All 32 current
  Journal images have unique hashes and source URLs.
- **Inter** font, by Rasmus Andersson and The Inter Project Authors, SIL OFL 1.1.
- Code in this repository is MIT licensed (see [LICENSE](./LICENSE)); third-party assets keep
  their own licences.

## Acknowledgements

Layout, motion and interaction patterns are modelled on the Rallyo Club reference site
(<https://rallyo-ebon.vercel.app/>). The Journal's editorial layout and content-agent workflow
take inspiration from the Gracewood Industry blog and content agent reference. All Trisea Club
branding, copy, photography and code in this repository are original to this project.
