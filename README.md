# A Life of Love and Legacy

A digital memorial for **Olaosebikan Taiwo** (29 October 1962 – 29 November 2026): a permanent home for his story, photographs, and the tributes of everyone whose life he touched.

Built with Next.js (App Router), TypeScript, Tailwind CSS and Supabase (Postgres, Storage, Auth).

---

## What's included

**Public site** (mobile-first, because most visitors arrive from WhatsApp)

| Route | What it does |
| --- | --- |
| `/` | Hero with portrait, welcome message, story chapters, photo collage, legacy, featured tributes, invitation to write |
| `/his-story` | Eight biography chapters (alternating text and photographs) and a life timeline |
| `/gallery` | Masonry archive with category filters, full-screen lightbox (keyboard, swipe), shareable photo links (`/gallery?photo=<id>`) |
| `/tributes` | Approved tributes as letters, featured tributes, "read full tribute" view, load more |
| `/write-a-tribute` | No-account submission form with validation, character counter, photo preview, upload progress |
| `/share-photos` | Anyone can share up to 10 photographs at a time, each with a title and optional date. The family approves each one into the gallery, credited "Shared by …" |

**Family dashboard** (`/admin`, administrators only)

- Overview: tribute counts by status, photographs, a checklist of content still marked as placeholder
- Tributes: search, filter, read, edit, attach/replace/remove a photograph, approve, reject, return to pending, feature/unfeature, delete
- Gallery: bulk upload with progress, titles/captions, categories, dates, descriptions, reorder, feature, delete, set hero portrait
- Photo adjuster: rotate (quarter turns), zoom and drag/pinch to frame — before uploading and for photos already on the site (gallery, portraits, story, timeline, tribute photos)
- Compression: every upload is resized (2400px for the family, 2000px for visitors), converted to WebP where supported and squeezed under ~700 KB / 600 KB, with all metadata (including GPS) removed; replaced photos are deleted from storage
- Shared photos: review photographs sent in by visitors — edit the title, pick a category, approve into the gallery (with or without a "Shared by" credit), decline or delete
- Memorial content: name, dates, every homepage message, hero and welcome photographs
- His Story, Timeline and Legacy editors

**Sharing:** WhatsApp (prefilled invitation), native device sharing, copy link. Links are built from the address the visitor is on, so they always point at the deployed site.

**Analytics** (`/admin/analytics`): page views, daily visitors, top pages, where visitors came from (QR code, WhatsApp, Google…), countries, devices, and activity: tributes started and sent, photos shared, share-button taps, tributes and photos opened. Anonymous and cookie-free: a visitor is a daily-changing hash, no names, emails or IP addresses are stored, bots and "Do Not Track" browsers are skipped. Add `?ref=<name>` to any link you hand out (e.g. `?ref=flyer`) to see how many visits it brings; dashboard QR codes add `?ref=qr` automatically.

**SEO:**
- Titles carry his name and years ("Olaosebikan Taiwo (1962–2026)"), and both name orders are recognised (Olaosebikan Taiwo / Taiwo Olaosebikan).
- Every approved tribute has its own page (`/tributes/<id>`) with a quote preview image for WhatsApp and social media, and is listed in the sitemap.
- Structured data (schema.org): `Person` (birth and death dates, portrait), `WebSite`, `ProfilePage`, `AboutPage`, `ImageGallery`, `CollectionPage`, `Article` per tribute, and breadcrumbs.
- Sitemap with photos and tributes, `robots.txt`, canonical URLs, `www` → main domain redirect, home-screen icon and web manifest.
- Optional Google/Bing verification through `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` / `NEXT_PUBLIC_BING_SITE_VERIFICATION`. After deploying, add the site in Google Search Console and submit `https://<your-domain>/sitemap.xml`.

### About placeholder content

Only the details the family provided are presented as fact: his name, dates of birth and passing, the memorial title, tagline and messages. Every other piece of content (biography chapters, legacy items, timeline milestones) starts **marked as a placeholder**. Visitors see placeholders as "still being written / to be shared by the family", never as biography. Placeholders are highlighted in the dashboard and listed on the Overview checklist. Saving real text into a chapter clears its placeholder flag automatically.

No faces are generated. The first family photographs ship with the site in `public/photos/` (resized, with metadata removed); the studio portrait is the homepage hero and social preview. If every portrait is removed, the hero shows an "OT" monogram in an arched frame.

---

## Setup

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com) and create a new project. Choose a region close to your visitors, for example `eu-west` for Nigeria and the UK.

### 2. Run the database migration and seed

Use **either** option.

**Option A: SQL Editor (no tools needed).** In Supabase → SQL Editor, run these files in order:

1. `supabase/migrations/20261202000000_initial_schema.sql`
2. `supabase/migrations/20261202010000_photo_submissions_and_family_photos.sql`
3. `supabase/migrations/20261203000000_public_tribute_fallback.sql`
4. `supabase/migrations/20261203010000_pin_tribute.sql`
5. `supabase/migrations/20261204000000_analytics.sql`
6. `supabase/seed.sql`

> Already ran the first two files before photo sharing was added? Just run file 2 — it also adds the first family photographs and sets the homepage portraits if none are chosen.

**Option B: Supabase CLI.**

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push              # applies supabase/migrations
# then paste supabase/seed.sql into the SQL Editor and run it
```

This creates all tables, Row Level Security policies, column privileges, and two storage buckets:

- `gallery`: public. Holds gallery, portrait, story and timeline photographs.
- `tribute-photos`: private. Holds everything visitors upload (tribute photos and shared photographs). Tribute photos are shown through short-lived signed URLs after approval; approved shared photographs are copied into `gallery`.

### 3. Create your administrator account

1. Supabase → **Authentication → Users → Add user**. Enter your email and a strong password, and tick "Auto confirm user".
2. Supabase → SQL Editor, run:

   ```sql
   insert into public.admin_users (auth_user_id, role)
   select id, 'owner' from auth.users where email = 'you@example.com';
   ```

   Repeat for any other family administrators, with role `admin`.
3. **Recommended:** Authentication → Providers → Email → turn off **"Allow new users to sign up"**. Admin access already requires a row in `admin_users`, so this is an extra safeguard.

### 4. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in the values from Supabase → Project Settings → API. Keep `SUPABASE_SERVICE_ROLE_KEY` secret: it is only read on the server.

### 5. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000 and sign in at http://localhost:3000/admin.

> Without Supabase variables the public site still renders with its default content, the tribute form explains that submissions aren't open yet, and `/admin` shows setup instructions.

### 6. Deploy to Cloudflare Workers

The site runs on Cloudflare Workers through the [OpenNext adapter](https://opennext.js.org/cloudflare). Config lives in `wrangler.jsonc` and `open-next.config.ts`.

**Option A: Git integration (recommended, deploys on every push)**

1. Cloudflare dashboard → **Workers & Pages → Create → Import a repository** and choose `DevEmmy/Taiwo-Olaosebikan`.
2. Build settings:
   - Build command: `npm run build` (this runs the OpenNext Cloudflare build)
   - Deploy command: `npx wrangler deploy`
3. **Build variables** (Settings → Build → Variables and secrets). These are baked into the site when it builds:
   - `NEXT_PUBLIC_SITE_URL`: your final URL, e.g. `https://taiwo-olaosebikan.<you>.workers.dev` or your own domain
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. **Runtime secrets** (Settings → Variables and secrets, type *Secret*):
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `RATE_LIMIT_SALT` (any long random string)
5. Deploy. Your site appears at `https://taiwo-olaosebikan.<your-subdomain>.workers.dev`. To use your own domain, go to the Worker → Settings → Domains & Routes → Add → Custom domain.

**Option B: deploy from your computer**

```bash
npx wrangler login
cp .env.example .env.local          # fill in the NEXT_PUBLIC_* values (used at build time)
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put RATE_LIMIT_SALT
npm run deploy
```

Before your first deploy, check:

- In Supabase → Authentication → URL Configuration, set the **Site URL** to your Cloudflare URL.
- Photographs are resized through **Cloudflare Images** (the `IMAGES` binding in `wrangler.jsonc`). The free allowance covers a family memorial comfortably. Images → Overview shows usage.
- `npm run preview` builds and runs the Worker locally in Cloudflare's runtime. For this, put `SUPABASE_SERVICE_ROLE_KEY` in `.dev.vars` (copy `.dev.vars.example`).
- Pages render on each request, so admin edits show up immediately. No KV, R2 or D1 setup is needed.
- `wrangler.jsonc` sets `keep_vars: true`, so variables you set in the dashboard survive deploys.

---

### Running without the secret key

If `SUPABASE_SERVICE_ROLE_KEY` isn't set, the site still accepts **written tributes** through the `submit_tribute` database function (migration 3), which can only create pending tributes and is rate limited in the database. Visitor photo uploads are hidden until the key is added. The family can still attach a photograph to any tribute from the dashboard. Check the current state at `/api/health`.

## How security works

Security is enforced in the database, not just in the interface.

- **Row Level Security** on every table. Anonymous visitors can only read public content and **approved** tributes. Pending and rejected tributes are invisible to them.
- **Contributor emails** are protected by column privileges: the `anon` role cannot select `email_private` at all. Signed-in users who are not administrators cannot read tributes at all.
- **Admin rights** come from `admin_users`, checked by the `is_admin()` SQL function inside every write policy. Every admin page and server action also re-checks on the server.
- **Submissions** go through `POST /api/tributes`. The server:
  - validates every field with Zod;
  - checks a honeypot field and a minimum time spent on the form;
  - rate-limits to 5 submissions per hour per (hashed) IP;
  - verifies the photo's actual file signature (JPEG, PNG or WebP, max 4 MB);
  - stores it with the service role as `pending`, never featured.

  Nothing is ever published automatically.
- **No HTML is ever rendered from user content.** React escapes everything, and line breaks are preserved with CSS. The one `dangerouslySetInnerHTML` is the structured-data script, which is JSON-encoded with `<` escaped.
- Admin routes send `noindex` and are excluded in robots.txt. Security headers (`nosniff`, frame options, referrer policy) are set in `next.config.ts`.

---

## Editing content later

Everything is editable from the dashboard. There is no need to touch code:

| To change… | Go to |
| --- | --- |
| Name, dates, homepage messages, portraits | `/admin/content` |
| Biography chapters (text and photos) | `/admin/story` |
| Timeline milestones | `/admin/timeline` |
| Values, teachings, sayings | `/admin/legacy` |
| Photographs | `/admin/gallery`. The star features a photo on the homepage collage; the portrait button makes it the hero image |
| Photographs shared by visitors | `/admin/photos`. Approve to add to the gallery |
| Tributes | `/admin/tributes`. Approve to publish, star to feature, pin one to show first on the homepage. Homepage order: pinned, then family (spouse, children, relatives), then everyone else; featured first within each group, newest first |

Changes appear on the public site immediately.

The default wording lives in `src/content/defaults.ts` (used before Supabase is connected) and `supabase/seed.sql` (the initial database content).

---

## Development

```bash
npm run dev         # local development
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm test            # unit tests (validation, spam checks, submission pipeline, sharing)
npm run build       # production build for Cloudflare (Next.js + OpenNext → .open-next/)
npm run preview     # build for Cloudflare and run locally in the Workers runtime
npm run deploy      # build and deploy to Cloudflare
npm run check       # all of the above

# Database tests: migration + seed (twice, idempotent) + RLS assertions
# against any throwaway Postgres 15+:
PGHOST=localhost PGPORT=5432 PGUSER=postgres npm run test:db
```

### Project structure

```
src/
  app/
    (site)/            public pages: home, his-story, gallery, tributes, write-a-tribute
    admin/             login, dashboard pages, server actions (actions.ts)
    api/tributes/      public submission + load-more endpoints
    opengraph-image.tsx, sitemap.ts, robots.ts
  components/
    site/ story/ gallery/ tributes/   public UI
    admin/                                  dashboard UI
  content/defaults.ts  default copy (mirrors supabase/seed.sql)
  lib/
    data.ts            public reads (anon client, RLS-limited)
    submit-tribute.ts  validation, spam protection, rate limiting, storage
    validation.ts      Zod schemas shared by client and server
    auth.ts            admin checks
    supabase/          anon, session and service-role clients
supabase/
  migrations/          schema, RLS, storage
  seed.sql             initial content
  tests/               RLS test harness for plain Postgres
tests/                 Vitest unit tests
```

### Design system

Defined in `src/app/globals.css`:

- **Colours:** ivory `#F7F3EC`, sand `#E8DED0`, muted gold `#A58B68` (decorative), deep gold `#7A6243` (small text, meets contrast requirements), earth `#51463B`, charcoal `#292725`.
- **Type:** Cormorant Garamond for headings, Inter for body text. Both are self-hosted, so pages make no external font requests.
- **Motion:** add `<Reveal variant="…">` (or `revealProps()` in client components) to animate anything in as it enters the viewport and gently out as it leaves. Variants: `up` (default), `fade`, `left`, `right`, `scale`, `blur`, `mask` (photo curtain), `draw` / `draw-center` (gold lines). The homepage plays an opening sequence; the hero portrait drifts, the timeline draws itself and a progress line tracks reading on His Story (scroll-linked, where supported). The header slides away while scrolling down and returns on scroll up. Everything stays visible without JavaScript and is still when the visitor prefers reduced motion.
