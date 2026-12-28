# Trisea Club — [trisea.club](https://trisea.club)

Marketing website for **Trisea Club**, a 10m air rifle and 10m air pistol shooting club.
Built as a single **Next.js monolith** (App Router): server-rendered React frontend plus
route handlers in one codebase, no external services required to run.

The layout follows the Rallyo Club reference UI/UX end to end (hero + notch, scroll-reveal
sections, sliders, tabs, carousels, share, floating dock, mobile menu, footer join form) with
Trisea Club branding, shooting-specific copy and real air rifle / air pistol photography from
the internet.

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
- **Responsive** — fluid 1440-unit scale above 1024px, tablet (768px+) and mobile (390px)
  layouts tested, no horizontal overflow.
- **SEO & metadata** — title/description/OG/Twitter cards, canonical, `SportsClub` JSON-LD,
  `sitemap.xml`, `robots.txt`, SVG favicon (`app/icon.svg`).
- **Extra routes** — `/privacy`, `/terms`, custom 404 page.
- **Accessibility** — semantic landmarks, labelled controls, `aria-expanded`/`aria-live`
  states, keyboard Escape to close menu/search, focus-visible rings, alt text for photos.

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16.5 (App Router, Turbopack), React 19.3, TypeScript 5.9 |
| Styling | Hand-written CSS (`.rl-*` design system in `app/globals.css`), self-hosted Inter variable font |
| Images | Local optimised JPEGs in `public/media/`, served through `next/image` |
| Backend | Next.js route handler `app/api/join/route.ts` (Node runtime), JSON file store or webhook |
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
CREDITS.md             Per-file photo/font credits and licences
```

## Content & configuration

Everything editable lives in **`lib/content.ts`**:

- brand name/email, hero copy and lane-card actions
- nav links, intro cards/slides, program copy + gallery paths
- facilities, aim/experience text, membership plans (titles, prices, badges, images)
- coaches (names, roles, photos), footer link columns, social URLs, form labels/messages

Images live in `public/media/`; replace a file with the same name or update the path in
`lib/content.ts`. Social links, coach identities, membership prices and
`hello@trisea.club` are **placeholders** to confirm with the club before launch. No street
address or phone number is shown, matching the reference layout.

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
- On Vercel or other serverless platforms the local filesystem is read-only/ephemeral: set
  `TRISEA_LEADS_WEBHOOK` (Zapier/Make/Formspree/own endpoint) or swap `lib/leads.ts` for a
  database/KV. On a VPS / Node host the JSON file persists as-is.

## Deployment

### Vercel (recommended)

1. Import the GitHub repo (`BenitoJD/Trease`) at <https://vercel.com/new> — framework preset
   **Next.js** is detected automatically (`next build`, output handled by Vercel).
2. Add `TRISEA_LEADS_WEBHOOK` in Project → Settings → Environment Variables if you want form
   leads persisted on serverless.
3. Deploy. CLI equivalent: `npx vercel link && npx vercel --prod`.

### Connecting trisea.club

At build time `trisea.club` resolved to a parked/lander page, so DNS still needs to be pointed
at the deployment:

1. In Vercel → Project → **Domains**, add `trisea.club` (apex) and `www.trisea.club`.
2. At the domain registrar (or by using Vercel's nameservers):
   - Apex `A` record → `76.76.21.21` (confirm the current value shown in Vercel's domain panel)
   - `www` `CNAME` → `cname.vercel-dns.com`
   - or switch nameservers to `ns1.vercel-dns.com` / `ns2.vercel-dns.com`
3. Wait for DNS propagation — Vercel issues the TLS certificate automatically.

### Other Node hosts

```bash
npm ci
npm run build
npm start          # or run behind nginx/pm2 on port 3000
```

Keep the `data/` directory writable (or set `DATA_DIR`) so the join form can store leads.

## Quality checks performed

- `npx tsc --noEmit` clean; `npm run build` clean (static home/privacy/terms/404 + dynamic API route).
- Automated browser checks at 1440px and 390px: intro slider, program tabs, gallery arrows and
  counter wrap, share button (Web Share / clipboard fallback / abort), dock show-hide, desktop
  search filter + navigation + empty state, mobile menu, mobile search, track arrows, Escape to
  close, plan → interest → form submit success, invalid email blocked, all reveal elements
  observed, `/privacy`, `/terms`, 404, `sitemap.xml`, `robots.txt`.
- API checks: valid lead stored, invalid email `400`, honeypot returns `200` without storing.
- Visual screenshots compared against the Rallyo reference at desktop, tablet and mobile.

## Image credits & licences

See **[CREDITS.md](./CREDITS.md)**. Summary:

- Air rifle & air pistol photography from Wikimedia Commons by **Martin Rulsch** and
  **BugWarp** — [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Several
  files are cropped/colour-graded; adaptations remain CC BY-SA 4.0 with attribution.
- Coach portraits from **Pexels** (cottonbro studio, DAVID BARAHONA, Drago Rapovac, Tima
  Miroshnichenko) under the Pexels License.
- **Inter** font by Rasmus Andersson / The Inter Project Authors — SIL OFL 1.1.
- Code in this repository is MIT licensed (see [LICENSE](./LICENSE)); third-party assets keep
  their own licences.

## Acknowledgements

Layout, motion and interaction patterns are modelled on the Rallyo Club reference site
(<https://rallyo-ebon.vercel.app/>). All Trisea Club branding, copy, photography and code in
this repository are original to this project.
