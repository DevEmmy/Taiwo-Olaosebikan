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

**Family dashboard** (`/admin`, administrators only)

- Overview: tribute counts by status, photographs, a checklist of content still marked as placeholder
- Tributes: search, filter, read, edit, approve, reject, return to pending, feature/unfeature, delete
- Gallery: bulk upload with progress, captions, categories, dates, descriptions, reorder, feature, delete, set hero portrait
- Memorial content: name, dates, every homepage message, hero and welcome photographs
- His Story, Timeline and Legacy editors

**Sharing:** WhatsApp (prefilled invitation), native device sharing, copy link. Links are built from the address the visitor is on, so they always point at the deployed site.

**SEO:** per-page titles and descriptions, Open Graph and Twitter cards, a generated social preview image (uses the hero portrait once uploaded), sitemap, robots.txt, canonical URLs, `Person` structured data.

### About placeholder content

Only the details the family provided are presented as fact: his name, dates of birth and passing, the memorial title, tagline and messages. Every other piece of content (biography chapters, legacy items, timeline milestones) starts **marked as a placeholder**. Visitors see placeholders as "still being written / to be shared by the family", never as biography. Placeholders are highlighted in the dashboard and listed on the Overview checklist. Saving real text into a chapter clears its placeholder flag automatically.

No faces are generated. Until a portrait is uploaded, the hero shows an "OT" monogram in an arched frame.

---

## Setup

### 1. Create a Supabase project

Go to [supabase.com](https://supabase.com) and create a new project. Choose a region close to your visitors, for example `eu-west` for Nigeria and the UK.

### 2. Run the database migration and seed

Use **either** option.

**Option A: SQL Editor (no tools needed).** In Supabase → SQL Editor, run these files in order:

1. `supabase/migrations/20261202000000_initial_schema.sql`
2. `supabase/seed.sql`

**Option B: Supabase CLI.**

```bash
npx supabase login
npx supabase link --project-ref <your-project-ref>
npx supabase db push              # applies supabase/migrations
# then paste supabase/seed.sql into the SQL Editor and run it
```

This creates all tables, Row Level Security policies, column privileges, and two storage buckets:

- `gallery`: public. Holds gallery, portrait, story and timeline photographs.
- `tribute-photos`: private. Holds visitor uploads, shown only through short-lived signed URLs after approval.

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

### 6. Deploy (Vercel recommended)

1. Import the repository in Vercel.
2. Add the environment variables from `.env.example` to Production (and Preview if you want previews to work).
3. Deploy, then set `NEXT_PUBLIC_SITE_URL` to your final domain and redeploy.
4. In Supabase → Authentication → URL Configuration, set the **Site URL** to the same domain.

Any Node host that runs Next.js works. Tribute photos are resized in the browser to under 4 MB, so they fit within Vercel's request limits. Admin uploads go directly to Supabase Storage.

---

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
| Tributes | `/admin/tributes`. Approve to publish, star to feature on the homepage |

Changes appear on the public site immediately. Pages are cached for a few minutes and refreshed on every save.

The default wording lives in `src/content/defaults.ts` (used before Supabase is connected) and `supabase/seed.sql` (the initial database content).

---

## Development

```bash
npm run dev         # local development
npm run lint        # ESLint
npm run typecheck   # TypeScript
npm test            # unit tests (validation, spam checks, submission pipeline, sharing)
npm run build       # production build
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
- **Motion:** content fades in as you scroll, and stays visible without JavaScript or when the visitor prefers reduced motion.
