# US-Bangladesh Yellow Pages 2026 — Handover Guide & Operations Manual

> **Audience:** the developer(s) and administrator(s) taking over this project and launching their own instance.
> **State of the code at handover:** 69/69 unit tests passing, `tsc --noEmit` and ESLint clean, production build passing.
> **Prepared:** December 2026.

---

## Table of contents

1. [What this product is](#1-what-this-product-is)
2. [Launch checklist (new owner)](#2-launch-checklist-new-owner)
3. [Architecture at a glance](#3-architecture-at-a-glance)
4. [External services & accounts](#4-external-services--accounts)
5. [Local development setup](#5-local-development-setup)
6. [Environment variables reference](#6-environment-variables-reference)
7. [Codebase tour](#7-codebase-tour)
8. [Data model](#8-data-model)
9. [Authentication, roles & access control](#9-authentication-roles--access-control)
10. [Feature walkthroughs (how each flow works)](#10-feature-walkthroughs)
11. [API reference](#11-api-reference)
12. [Theming & branding](#12-theming--branding)
13. [Deployment (Vercel)](#13-deployment-vercel)
14. [Database operations](#14-database-operations)
15. [Administrator's manual (non-technical)](#15-administrators-manual-non-technical)
16. [Testing & quality](#16-testing--quality)
17. [Troubleshooting runbook](#17-troubleshooting-runbook)
18. [Known issues & technical debt](#18-known-issues--technical-debt)
19. [Roadmap](#19-roadmap)
20. [Reference documents](#20-reference-documents)

---

## 1. What this product is

A web-based **business directory for the Bangladeshi-American community** (“yellow pages”).

| Who | What they can do |
|---|---|
| **Business owners** (no account needed) | Submit a listing through a 5-step form at `/submit`, upload a logo, and later edit it through a private emailed link. |
| **Public visitors** (not signed in) | Browse/search approved listings at `/directory`, seeing only **name, category, logo and phone**. |
| **Signed-in users** (Google sign-in) | See **full listing details** (contact name, email, WhatsApp, address, website, socials, hours, services). Pages are watermarked with their name/email and copying is discouraged. |
| **Admins** | Approve / reject / archive / edit listings, manage categories, grant/revoke user access, read the audit log. |
| **Super Admins** | Everything an admin can do, plus promote/demote admins and change site colours (Settings). |

Key product principles: listings are **moderated** (nothing is public until an admin approves it), every sensitive action is **audit-logged**, and contact data is protected against casual scraping (watermark, copy deterrent) and submissions are rate-limited.

---

## 2. Launch checklist (new owner)

The new owner runs their **own** copy of the app on their own accounts. Nothing is transferred from the original deployment. Budget about two hours. Everything below fits in free tiers except Vercel, where commercial use needs the Pro plan.

### 2.1 Create the accounts

| Service | What to create | You’ll copy out |
|---|---|---|
| GitHub | Fork the repo, or clone it and push to a repo you own | Repo URL |
| Supabase | New project (pick a US region; save the DB password) | Project URL, anon key, service-role key, two DB connection strings |
| Google Cloud | OAuth client for “Sign in with Google” | Client ID and secret |
| Resend | Account, then add and verify your sending domain | API key, sender address |
| Upstash | Redis database (optional but recommended) | REST URL and token |
| Vercel | Account linked to your GitHub | — |
| Domain | Any registrar (optional; Vercel gives you `*.vercel.app`) | Domain name |

### 2.2 Supabase

1. **Database URLs.** Project → **Connect** → ORMs → Prisma. Use the **transaction pooler** string (port `6543`, add `?pgbouncer=true`) as `DATABASE_URL`, and the **session/direct** string (port `5432`) as `DIRECT_URL`. Using 5432 for `DATABASE_URL` exhausts connections on Vercel.
2. **API keys.** Project Settings → API: copy the project URL, `anon` key and `service_role` key.
3. **Storage.** Create a **public** bucket named exactly `yellow-book`.
4. **Auth → URL Configuration.** Site URL = your production URL. Redirect URLs: `http://localhost:3000/**` and `https://<your-domain>/**` (add preview URLs like `https://*-<team>.vercel.app/**` if you want sign-in on previews).
5. **Auth → Providers → Google.** Enable it once you have the Google client (next step). Copy the **callback URL** it shows, `https://<project-ref>.supabase.co/auth/v1/callback`.

### 2.3 Google sign-in

1. Google Cloud Console → APIs & Services → **OAuth consent screen**: External, app name, support email, your domain. **Publish** it, or only test users can sign in.
2. **Credentials → Create OAuth client ID → Web application.** Authorised redirect URI = the Supabase callback URL from 2.2.5.
3. Paste the client ID and secret into Supabase → Auth → Providers → Google.

### 2.4 Email (Resend) and rate limiting (Upstash)

1. Resend → Domains → add your domain and create the DNS records it lists (SPF, DKIM). Wait for **Verified**, then create an API key. `EMAIL_FROM` must use that domain, e.g. `noreply@yourdomain.com`.
2. Upstash → create a Redis database → copy the **REST** URL and token. Without them the app still works, but rate limiting is off.

### 2.5 Create the database

From your machine, with a `.env.local` filled in (see §6; copy `.env.example`):

```bash
npm install
npm run db:push      # creates all tables in your Supabase database
npm run db:seed      # loads the default category groups and categories
```

Then **turn on row-level security**. The app talks to the database through Prisma as the table owner, which RLS doesn’t restrict, but Supabase also exposes every table through its public REST API using the anon key that every browser receives. RLS with no policies closes that door. Run in Supabase → SQL Editor:

```sql
ALTER TABLE category_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings        ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles   ENABLE ROW LEVEL SECURITY;
ALTER TABLE access_grants   ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs      ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings   ENABLE ROW LEVEL SECURITY;
```

Afterwards, Supabase → **Advisors** should show no “RLS disabled in public” warnings. Repeat this for any table you add later.

### 2.6 Deploy on Vercel

1. Vercel → **Add New → Project** → import your repo. Framework: Next.js; the build command comes from `package.json`.
2. Add every variable from §6 under **Environment Variables** (Production, and Preview if you want previews to work). Generate `CRON_SECRET` with `openssl rand -hex 32`. Set `NEXT_PUBLIC_APP_URL` to your real production URL; emailed edit links use it.
3. Deploy. The weekly audit-log cleanup cron in `vercel.json` registers automatically.
4. Optional: Settings → Domains → add your domain, then update `NEXT_PUBLIC_APP_URL`, the Supabase Site URL and redirect URLs, and redeploy.

### 2.7 First sign-in and smoke test

1. Open the site and sign in with Google.
2. Make yourself Super Admin in Supabase → SQL Editor:
   ```sql
   UPDATE user_profiles SET role = 'SUPER_ADMIN' WHERE email = 'you@example.com';
   ```
3. Check: `/admin` opens; submit a test listing with a logo at `/submit`; the edit-link email arrives; approve the listing and confirm the approval email; the listing shows in `/directory` both signed in and signed out.
4. Optional: set `NEXT_PUBLIC_THEME` and adjust colours under Admin → Settings.

### 2.8 Before announcing the site

The code is complete for running the directory, but an official public site also needs things that aren’t built yet:

1. **Privacy policy and terms of use pages.** The site collects names, emails, phone numbers and addresses, and US state laws (e.g. California’s CalOPPA) require a posted privacy policy. Google’s OAuth consent screen also asks for privacy-policy and terms links. Add pages such as `src/app/privacy/page.tsx` and `src/app/terms/page.tsx` and link them from the footer.
2. **A contact address.** Add a support email or contact page, and mention it in the rejection email in `src/lib/email.ts`, which currently says “contact us” with no address.
3. **Final branding.** Replace hard-coded names if needed (§12), and replace `src/app/favicon.ico`.
4. **Fix the Dependabot advisories** (§18, item 0) before real users arrive.
5. **Backups.** On Supabase’s free plan, schedule your own `pg_dump` (§14.5).

### 2.9 Bringing over existing listings (optional)

Only if the new owner should start with the original directory’s data. The original owner exports it (this holds people’s contact details, so send it privately and delete copies afterwards):

```bash
pg_dump "$DIRECT_URL" --data-only --no-owner \
  -t category_groups -t categories -t listings > listings-export.sql
```

The new owner runs `npm run db:push` first, skips `db:seed` (the export includes categories), then loads it with `psql "$DIRECT_URL" -f listings-export.sql`. User accounts, grants and audit logs aren’t worth migrating; users simply sign in again. Logo URLs in the export still point at the old Supabase storage, so either copy the `logos/` files into the new `yellow-book` bucket and update `listings.logoUrl` to the new host, or let owners re-upload.

### 2.10 Security reminders

- Never commit `.env*` files; `.gitignore` blocks everything except `.env.example`. Turn on GitHub secret scanning and push protection in your repo.
- The code is public (MIT). Security relies on server-side role checks and RLS, not on hiding the code.

## 3. Architecture at a glance

```
            Browser
               │
               ▼
 ┌───────────────────────────────┐      Vercel Cron (Sun 03:00 UTC)
 │  Next.js 14 (App Router)      │◄──── GET /api/cron/cleanup
 │  on Vercel (serverless)       │
 │                               │
 │  middleware.ts                │  refresh Supabase session, security headers,
 │                               │  bounce anonymous users away from /admin
 │  Server Components (pages)    │──┐
 │  Route Handlers (/api/*)      │  │ Prisma (DATABASE_URL, pgbouncer :6543)
 └──────┬─────────┬────────┬─────┘  ▼
        │         │        │   ┌──────────────────────────┐
        │         │        │   │ Supabase PostgreSQL      │
        │         │        │   └──────────────────────────┘
        │         │        └──► Supabase Auth (Google OAuth)
        │         └───────────► Supabase Storage bucket "yellow-book" (logos)
        ├─────────────────────► Resend (transactional email)
        └─────────────────────► Upstash Redis (rate limiting, optional)
```

| Layer | Technology |
|---|---|
| Framework | Next.js **14.2** (App Router, Server Components, Route Handlers), React 18, TypeScript |
| UI | Tailwind CSS 3 + shadcn/ui (Radix primitives), lucide-react icons |
| Client state | Zustand (only for the multi-step submission form) |
| Validation | Zod (`src/lib/validations.ts`) shared by client and server |
| ORM / DB | Prisma 5 → Supabase PostgreSQL |
| Auth | Supabase Auth with Google OAuth, cookie sessions via `@supabase/ssr` |
| Files | Supabase Storage (public bucket `yellow-book`, folder `logos/`) |
| Email | Resend |
| Rate limiting | Upstash Redis + `@upstash/ratelimit` (fails **open** if not configured) |
| Hosting / cron | Vercel |
| Tests | Vitest |

Important design decision: **Supabase is used for auth and storage only. All application data goes through Prisma**, not Supabase’s client or Row Level Security. Authorization is enforced in our server code (`src/lib/auth.ts` and each API route).

---

## 4. External services & accounts

| Service | Used for | Free tier OK? | Notes |
|---|---|---|---|
| **Vercel** | Hosting, builds, cron | Yes (Hobby), but Hobby is non-commercial — use Pro if monetising | Build command: `prisma generate && next build` |
| **Supabase** | Postgres, Auth, Storage | Yes | Free projects **pause after ~7 days of inactivity** — upgrade or keep active |
| **Google Cloud** | OAuth client for “Sign in with Google” | Yes | Authorised redirect URI must be Supabase’s `/auth/v1/callback` |
| **Resend** | Edit-link, approval and rejection emails | Yes (limited volume) | Sending domain must be verified (SPF/DKIM) or mail will fail/spam |
| **Upstash Redis** | Rate limiting | Yes | Optional; without it rate limiting is silently disabled |

---

## 5. Local development setup

### Prerequisites
- Node.js 20 LTS and npm (`.nvmrc` pins 20; run `nvm use`)
- Access to a Supabase project (production or, preferably, a separate dev project)

### Steps

```bash
git clone https://github.com/subirroy71/us-bangladesh-yellow-pages.git
cd us-bangladesh-yellow-pages
npm install

cp .env.example .env.local      # then fill in values — see §6
npm run db:generate             # generate Prisma client
npm run db:push                 # create/update tables (dev DB only!)
npm run db:seed                 # load category groups & categories (idempotent)

npm run dev                     # http://localhost:3000
```

For a brand-new environment, set up Supabase, Google sign-in and the other services first, following §2.

### npm scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | `prisma generate && next build` (what Vercel runs) |
| `npm start` | Run the production build locally |
| `npm run lint` | ESLint (`next/core-web-vitals`) |
| `npm test` / `npm run test:run` | Vitest watch / single run |
| `npm run db:generate` | Regenerate Prisma client after schema edits |
| `npm run db:push` | Push `schema.prisma` to the DB (no migration files) |
| `npm run db:seed` | Seed categories from `prisma/seed.ts` |
| `npm run db:studio` | Prisma Studio — GUI for browsing/editing data |

---

## 6. Environment variables reference

Defined in `.env.local` locally and in **Vercel → Settings → Environment Variables** in production. Template: `.env.example`.

| Variable | Required | Exposed to browser | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Yes | Supabase anon key (auth in browser & server) |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes | **No — keep secret** | Used only by `/api/upload` to write to Storage |
| `DATABASE_URL` | Yes | No | **Transaction pooler**, port **6543**, must end with `?pgbouncer=true` |
| `DIRECT_URL` | Yes (for schema changes) | No | Session/direct connection, port **5432** — used by `prisma db push`/migrate |
| `RESEND_API_KEY` | Yes | No | Email sending |
| `EMAIL_FROM` | Yes | No | Sender address on a Resend-verified domain (fallback: `noreply@yellowbook.us`) |
| `UPSTASH_REDIS_REST_URL` | Optional | No | Rate limiting; omit → no rate limiting |
| `UPSTASH_REDIS_REST_TOKEN` | Optional | No | ″ |
| `CRON_SECRET` | Yes | No | Vercel sends `Authorization: Bearer <CRON_SECRET>` to the cron route |
| `NEXT_PUBLIC_APP_URL` | Yes | Yes | Absolute base URL used in emailed edit links |
| `NEXT_PUBLIC_THEME` | Optional | Yes | `bangladesh` (default) \| `india` \| `default` — sets site name/tagline |

> **Why two DB URLs?** Vercel spins up many short-lived functions. Supabase’s session pooler (5432) has a tiny connection limit and was exhausted in production (fixed in commit `51e3238`). The transaction pooler (6543 + `pgbouncer=true`) handles serverless concurrency; Prisma schema operations need the direct URL.

---

## 7. Codebase tour

```
prisma/
  schema.prisma          DB models & enums (source of truth for the data model)
  seed.ts                Category groups + categories (idempotent upserts)
src/
  middleware.ts          Session refresh, security headers, /admin login redirect
  app/
    layout.tsx           Root layout: theme class, DB colour overrides, toaster, copy-deterrent
    page.tsx             Home page (hero, flag strip, approved-listing count)
    submit/              Public 5-step submission wizard (+ /submit/success)
    edit/[token]/        Owner edit page reached via emailed magic link
    directory/           Public/authenticated directory list & search
    directory/[id]/      Listing detail (limited when signed out)
    auth/login/          Google sign-in page
    auth/callback/       OAuth code exchange → upserts UserProfile → logs LOGIN
    access-denied/       Shown to signed-in non-admins who hit /admin
    admin/               Admin console (layout calls requireAdmin())
      page.tsx           Dashboard: status counts + 10 most recent submissions
      listings/          Review, approve/reject/archive, inline edit
      categories/        Manage groups & categories (add, rename, disable, reorder)
      users/             All signed-in users: grant/revoke access, promote/demote admins
      audit/             Filterable audit log
      settings/          Colour picker for theme overrides (Super Admin)
    api/
      listings/          POST  new submission
      listings/edit/[token]/  GET/PUT owner edit via token
      upload/            POST  logo upload to Supabase Storage
      admin/listings/    POST status change, PATCH inline edit
      admin/categories/  POST category actions
      admin/users/       POST access/role actions
      admin/audit/       GET  audit log JSON
      admin/settings/    GET/PUT theme overrides
      cron/cleanup/      GET  delete audit logs older than 90 days
  components/
    ui/                  shadcn/ui primitives — generated; avoid hand-editing
    forms/               Submission/edit wizard steps
    directory/           Header, search, list, watermark, copy-deterrent
    admin/               Sidebar and admin tables/managers
  lib/
    auth.ts              getUser / getUserProfile / requireAuth / requireAdmin / requireDirectoryAccess
    prisma.ts            Prisma client singleton
    supabase/{client,server,middleware}.ts   Supabase clients per runtime context
    validations.ts       Zod schemas for listings
    categories.ts        getGroupedCategories()
    email.ts             Resend email templates
    audit.ts             logAudit() — never throws
    rate-limit.ts        Upstash limiters: 5/hour submissions, 30/min uploads (a 60/min directory limiter is defined but not applied)
    theme.ts             Community name/tagline by NEXT_PUBLIC_THEME
    theme-overrides.ts   Read/write CSS-variable overrides in site_settings
  stores/form-store.ts   Zustand store for the wizard
  __tests__/             Vitest tests (validations, categories, admin categories API)
```

**Conventions**
- Path alias `@/` → `src/`.
- Server-side data access happens directly in Server Components via Prisma; mutations go through `/api/*` route handlers.
- Every admin API route **re-checks the user’s role** itself — never rely on middleware alone.
- Use semantic Tailwind tokens (`bg-background`, `bg-card`, `text-foreground`, `text-muted-foreground`, `border`) rather than raw greys so the theme keeps working. Intentional exceptions: Google sign-in button (brand colours), watermark, status badges.

---

## 8. Data model

Defined in `prisma/schema.prisma`. Table names are snake_case via `@@map`.

```
CategoryGroup 1──* Category 1──* Listing

UserProfile 1──* AccessGrant (grantedTo)
UserProfile 1──* AccessGrant (grantedBy)

AuditLog      (standalone, references actors/resources by id string)
SiteSettings  (key/value store)
```

| Model (table) | Purpose | Notable fields |
|---|---|---|
| `CategoryGroup` (`category_groups`) | Top-level grouping, e.g. “Food & Dining” | `name` unique, `sortOrder`, `isActive` |
| `Category` (`categories`) | e.g. “Restaurant - Bangladeshi” | unique `(groupId, name)`, `sortOrder`, `isActive` |
| `Listing` (`listings`) | A business | `status` (PENDING/APPROVED/REJECTED/ARCHIVED), business/contact/address/social fields, `logoUrl`, **`editToken`** (unique, 32-char nanoid), `adminNotes`, `reviewedBy`, `reviewedAt` |
| `UserProfile` (`user_profiles`) | Anyone who has signed in | `supabaseId` & `email` unique, `role` (VIEWER/ADMIN/SUPER_ADMIN) |
| `AccessGrant` (`access_grants`) | Admin-issued directory access | `expiresAt?`, `revokedAt?`, `reason?`, `grantedById` |
| `AuditLog` (`audit_logs`) | Append-only activity log | `action` enum, `actorId`, `actorEmail`, `resource`, `resourceId`, `metadata` JSON, `ipAddress`, `userAgent` |
| `SiteSettings` (`site_settings`) | Key/value settings | currently only `theme_overrides` (JSON of CSS variables) |

Categories are **soft-deleted** (`isActive=false`) — never hard-delete a category that listings reference.

---

## 9. Authentication, roles & access control

### Sign-in flow
1. `/auth/login` → `supabase.auth.signInWithOAuth({ provider: "google" })`, `redirectTo=/auth/callback?next=<page>`.
2. Google → Supabase → `/auth/callback?code=…` exchanges the code for a cookie session.
3. Callback **upserts a `UserProfile`** (default role `VIEWER`) and writes a `LOGIN` audit entry, then redirects to `next`.
4. `middleware.ts` refreshes the session cookie on every request.

### Roles

| Role | How assigned | Capabilities |
|---|---|---|
| `VIEWER` | Automatic on first sign-in | Full listing details in the directory |
| `ADMIN` | Super Admin promotes via Admin → User Access | Admin console (listings, categories, users, audit) |
| `SUPER_ADMIN` | **Only via the database** (§14.4) | + promote/demote admins, Settings (theme) |

### Who sees what in the directory (current behaviour)

| Field | Signed out | Signed in (any role) |
|---|---|---|
| Name, category, logo, phone | ✅ | ✅ |
| Description, contact name, email, WhatsApp, website, services, languages, hours, socials, full address | 🔒 | ✅ |

> **Note on Access Grants:** the original design gated the directory behind an admin-issued `AccessGrant` (`requireDirectoryAccess()` in `src/lib/auth.ts`). Commit `5f4d7ba` opened the directory publicly, and **that function is no longer called anywhere** — any Google-signed-in user currently sees full details, regardless of grants. The “User Access” grant/revoke UI still records grants, but they don’t gate anything today. To restore gating, call `requireDirectoryAccess()` (or a non-redirecting variant) in `src/app/directory/page.tsx` and `src/app/directory/[id]/page.tsx` and use its result instead of `!!profile`. Decide this as a product question.

### Protection layers
- **Middleware**: anonymous requests to `/admin/*` redirect to login.
- **`src/app/admin/layout.tsx`**: `requireAdmin()` — non-admins → `/access-denied`.
- **Each admin API route**: re-verifies user + role from DB.
- **Headers**: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`.
- **Anti-scraping (deterrents, not security)**: per-user watermark + footer, right-click/copy/Ctrl+A/C/P blocking on `/directory*`, `select-none` cards.

---

## 10. Feature walkthroughs

### 10.1 Business submission (`/submit`)
1. Client wizard (`components/forms/submit-form-client.tsx`) — steps: Business Info → Contact → Address → Details (logo, social links, languages, services, hours) → Review. State held in Zustand (`stores/form-store.ts`); each step validated with Zod schemas from `lib/validations.ts`.
2. Logo step `POST /api/upload` (JPG/PNG/WebP ≤ 2 MB) → stored at `yellow-book/logos/<nanoid>.<ext>` → public URL returned.
3. Final `POST /api/listings` → server re-validates with `fullListingSchema`, rate-limits (5/hour/IP), creates listing as `PENDING` with a fresh `editToken`, logs `SUBMIT_LISTING`, and emails the owner an **edit link** (`<APP_URL>/edit/<token>`).

### 10.2 Owner edit (`/edit/[token]`)
- `GET /api/listings/edit/[token]` loads the listing (token stripped from response).
- `PUT` re-validates, saves, and **resets status to `PENDING`** (clears admin notes/review) so changes are re-moderated. Logs `EDIT_LISTING`.
- Tokens never expire and are reusable. If an owner loses the email, there is currently no “resend link” feature — an admin can look up `editToken` in Prisma Studio and send it manually.

### 10.3 Moderation (Admin → Listings)
- `POST /api/admin/listings` with `action` = `APPROVE` | `REJECT` | `ARCHIVE` (+ optional `notes`).
- Approve → email “approved”. Reject → email with reason (the notes). Archive → no email.
- `PATCH /api/admin/listings` = inline edit of fields by an admin (does **not** change status or logo).

### 10.4 Categories (Admin → Categories)
Create/rename/disable/reorder groups and categories via `POST /api/admin/categories` (`CREATE_GROUP`, `UPDATE_GROUP`, `REORDER_GROUP`, `CREATE_CATEGORY`, `UPDATE_CATEGORY`, `REORDER_CATEGORY`). Disabled items disappear from the submission form; existing listings keep their category.

### 10.5 Users (Admin → User Access)
Lists every user who has signed in. Actions via `POST /api/admin/users`: `GRANT`, `REVOKE`, `REVOKE_BY_EMAIL`, and `SET_ROLE` (Super Admin only; can set `ADMIN` or `VIEWER`, never `SUPER_ADMIN`). A person must sign in once before they appear.

### 10.6 Audit log & retention
`logAudit()` writes to `audit_logs` and swallows its own errors so logging never breaks a request. A Vercel cron (`vercel.json`, **Sundays 03:00 UTC**) calls `/api/cron/cleanup`, which **deletes audit rows older than 90 days**. Change the cutoff in `src/app/api/cron/cleanup/route.ts` if you need longer retention.

### 10.7 Emails (`src/lib/email.ts`)
Three templates: edit link on submission, approval, rejection. Sends are fire-and-forget; failures are only logged to the server console (check Vercel logs and the Resend dashboard).

---

## 11. API reference

All bodies are JSON unless stated. Admin routes return `401` if not signed in and `403` if the role is insufficient.

| Method & path | Auth | Body / params | Notes |
|---|---|---|---|
| `POST /api/listings` | Public, 5/hr/IP | Full listing (see `fullListingSchema`) | → `201 {success, id}` |
| `GET /api/listings/edit/:token` | Token | — | Listing without `editToken` |
| `PUT /api/listings/edit/:token` | Token | Full listing | Resets to `PENDING` |
| `POST /api/upload` | Public, 30/min/IP | `multipart/form-data` `file` | → `{url}`; type checked from file bytes |
| `POST /api/admin/listings` | Admin | `{listingId, action, notes?}` | APPROVE/REJECT/ARCHIVE |
| `PATCH /api/admin/listings` | Admin | `{listingId, data}` | Inline edit |
| `POST /api/admin/categories` | Admin | `{action, …}` | See §10.4 |
| `POST /api/admin/users` | Admin (SET_ROLE: Super Admin) | `{action, email?/grantId?, role?, expiresAt?, reason?}` | See §10.5 |
| `GET /api/admin/audit` | Admin | `?action=&email=&page=` | Not used by the UI |
| `GET/PUT /api/admin/settings` | Super Admin | `{overrides: {"--primary": "160 80% 40%", …}}` | Keys must start with `--` |
| `GET /api/cron/cleanup` | `Bearer CRON_SECRET` | — | Called by Vercel cron |

---

## 12. Theming & branding

Three layers, lowest to highest precedence:

1. **CSS variables** in `src/app/globals.css` (HSL triplets, shadcn convention). Current “dark green Bangladesh” palette: `--background: 158 50% 8%`, `--card: 158 40% 11%`, `--foreground: 140 10% 92%`, `--primary: 160 80% 40%` (green), `--secondary: 353 90% 56%` (flag red), plus `--brand-*` tokens.
2. **`NEXT_PUBLIC_THEME`** (`src/lib/theme.ts`) selects the community name/tagline and adds a `theme-<name>` class on `<html>` (`bangladesh` | `india` | `default`). This is the hook for the “white-label for other communities” idea. Note: the name is still hard-coded in the home page footer, submit page, login page, directory page, admin sidebar and email templates — run `grep -rn "US-Bangladesh\|Yellow Pages 2026" src` when white-labelling.
3. **Database overrides** — Super Admin → Settings colour pickers save to `site_settings.theme_overrides`; `src/app/layout.tsx` reads them on every request and applies them as inline styles on `<html>`. “Reset” clears them.

Tailwind config (`tailwind.config.ts`) maps these variables to utility classes.

---

## 13. Deployment (Vercel)

- **Production** deploys automatically on push to `main`; every other branch/PR gets a **preview** deployment.
- Build: `prisma generate && next build` (Prisma client must be generated at build time).
- Cron: defined in `vercel.json`.
- To use the Vercel CLI locally, run `npx vercel link` once to connect this folder to your Vercel project.

### Release procedure
1. Branch from `main`, make changes.
2. `npm run lint && npm run test:run && npx tsc --noEmit && npm run build` locally.
3. If `schema.prisma` changed, apply DB changes **before** merging (see §14.2).
4. Open a PR → check the Vercel preview → merge to `main`.
5. Smoke test production: home page, `/directory`, sign in, `/admin`, submit a test listing.

### Rollback
Vercel → Deployments → pick the last good deployment → **Promote to Production** (instant). Note that a rollback does **not** revert database changes.

> ESLint errors fail the Vercel build (see commit `c599e6d`). Run `npm run lint` before pushing.

---

## 14. Database operations

### 14.1 Inspect / edit data
`npm run db:studio` (uses `.env.local`) or the Supabase dashboard’s Table Editor / SQL editor.

### 14.2 Changing the schema
The project uses **`prisma db push`** — there is **no `prisma/migrations` folder** and no migration history.
1. Edit `prisma/schema.prisma`.
2. `npm run db:push` against a dev DB, test.
3. Run `npm run db:push` against production (with production `DATABASE_URL`/`DIRECT_URL` in your shell) **before** deploying code that needs the change.
4. `db push` warns before destructive changes (dropping columns) — read the prompt carefully; take a backup first.

**Recommended:** baseline proper migrations so changes are reviewable and repeatable:
```bash
mkdir -p prisma/migrations/0_init
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > prisma/migrations/0_init/migration.sql
npx prisma migrate resolve --applied 0_init     # against production
# from then on: npx prisma migrate dev --name <change>   /   npx prisma migrate deploy
```

### 14.3 Seeding categories
`npm run db:seed` — safe to re-run (upserts). Edit `categoryData` in `prisma/seed.ts` to change the default taxonomy, though day-to-day changes should be made in Admin → Categories.

### 14.4 Creating / changing the Super Admin
There is no UI for granting `SUPER_ADMIN` (by design). The person must sign in once, then:
```sql
UPDATE user_profiles SET role = 'SUPER_ADMIN' WHERE email = 'new.owner@example.com';
-- demote the previous owner:
UPDATE user_profiles SET role = 'VIEWER' WHERE email = 'old.owner@example.com';
```
(Supabase → SQL Editor, or edit the row in Prisma Studio.)

### 14.5 Backups
Supabase takes daily backups on paid plans only. On the free plan, take your own periodically:
```bash
pg_dump "$DIRECT_URL" --no-owner --format=custom -f yellowbook-$(date +%F).dump
```
Logos live in Storage, not the DB — back up the `yellow-book` bucket separately if needed.

---

## 15. Administrator’s manual (non-technical)

**Signing in:** go to the site → *Sign in* → choose your Google account. If you are an admin, open `/admin` (or the Admin link).

**Daily routine — review new listings**
1. *Dashboard* shows counts of Pending / Approved / Rejected / Archived and the 10 latest submissions.
2. Open *Listings*, filter to **Pending**.
3. Open a listing to see all details and the logo. Check the business is real and the category fits.
4. Click **Approve** (owner gets an approval email and the listing goes live) or **Reject** with a short reason (the reason is emailed to the owner — write it politely).
5. Small fixes (typos, wrong category) — use **Edit** instead of rejecting.
6. **Archive** listings for businesses that closed; they disappear from the directory without notifying the owner.

**When an owner edits their listing** it returns to *Pending* and needs approving again.

**Categories** — *Categories* page: add a group or category, rename, move up/down, or disable. Disabling hides it from the submission form but keeps existing listings intact. Don’t create near-duplicates (e.g. “Restaurant” vs “Restaurants”).

**Users** — *User Access* lists everyone who has signed in. A person must sign in once before you can find them. Super Admins can make someone an **Admin** or demote them to **Viewer**.

**Audit Log** — every login, submission, approval, role change, etc. Filter by action or email. Entries older than 90 days are deleted automatically.

**Settings (Super Admin)** — change site colours with the colour pickers and Save; use Reset to go back to defaults. Check the site afterwards for readability.

**Owner lost their edit link?** Ask a developer to look up the listing’s edit token, or edit the listing yourself in the admin console.

---

## 16. Testing & quality

- `npm run test:run` — 69 tests across:
  - `src/__tests__/lib/validations.test.ts` — Zod schemas
  - `src/__tests__/lib/categories.test.ts` — category grouping
  - `src/__tests__/api/admin-categories.test.ts` — admin categories route (Prisma & Supabase mocked)
  - `src/__tests__/lib/image-type.test.ts` — upload file-signature check
  - `src/__tests__/lib/email.test.ts` — HTML escaping for emails
- `npx tsc --noEmit` — type check (clean at handover).
- `npm run lint` — must pass or Vercel build fails.
- Gaps: no tests for the listings/users/upload/edit-token route handlers, no end-to-end tests. Playwright against a preview deployment would be a good next step.

---

## 17. Troubleshooting runbook

| Symptom | Likely cause | Fix |
|---|---|---|
| Pages 500 with *“too many connections” / “max clients reached”* | `DATABASE_URL` points at port 5432 or lacks `?pgbouncer=true` | Use the transaction pooler (6543) with `pgbouncer=true` |
| *“prepared statement … already exists”* | Pooler URL without `pgbouncer=true` | Add `?pgbouncer=true` |
| Whole site down, DB unreachable | Supabase free project **paused** | Restore it in Supabase dashboard; consider paid plan |
| Google sign-in returns to `/auth/login?error=auth_failed` | Redirect URL not allowed in Supabase, or Google client secret wrong/rotated | Check Supabase Auth → URL Configuration and Google provider settings |
| Signed in but `/admin` shows Access Denied | Profile role is `VIEWER` | Promote in User Access or via SQL (§14.4) |
| Owners not receiving emails | Resend key invalid, `EMAIL_FROM` not on a verified domain, or spam | Check Vercel function logs for “Failed to send…”, Resend dashboard, domain DNS |
| Edit link points to localhost | `NEXT_PUBLIC_APP_URL` not set in Vercel | Set it and redeploy |
| Logo upload fails | Bucket `yellow-book` missing/not public, or service-role key wrong | Check Supabase Storage and `SUPABASE_SERVICE_ROLE_KEY` |
| Logos don’t display (`next/image` error) | `NEXT_PUBLIC_SUPABASE_URL` missing at build time | Set it in Vercel and redeploy |
| Vercel build fails | ESLint error, TS error, or Prisma generate failure | Run `npm run build` locally |
| Theme colours look wrong after a change | Bad DB override | Settings → Reset, or delete the `theme_overrides` row in `site_settings` |
| Spam submissions | Upstash not configured (rate limit fails open) | Configure Upstash env vars; consider adding CAPTCHA |
| Cron returns 401 | `CRON_SECRET` mismatch | Ensure it is set in Vercel (Production) and redeploy |

Logs: Vercel → Project → Logs (runtime), Supabase → Logs (DB/auth), Resend → Emails.

---

## 18. Known issues & technical debt

Ordered roughly by priority.

| # | Issue | Where | Suggested fix |
|---|---|---|---|
| 0 | **Outdated dependencies with security advisories** (GitHub → Security → Dependabot). Most serious: Next.js 14.2 is past end of life, and advisories for remote code execution are fixed only in Next.js 15.5.28+. Others: nanoid, cross-spawn, postcss, zod, ws, vite/vitest | `package.json` | **First task before launch:** run `npm audit fix` for non-breaking fixes, then upgrade to Next.js 15 (async `params`/`searchParams`/`cookies()`, see the official upgrade guide and `npx @next/codemod@canary upgrade latest`) and Vitest 4; rerun tests, lint and build |
| 1 | Supabase tables are exposed through the public REST API unless RLS is enabled | Supabase | Enable RLS on every table (§2.5) |
| 2 | `/api/upload` needs no sign-in (it is rate-limited at 30/min/IP and checks file signatures, but anyone can still upload) | `src/app/api/upload/route.ts` | Consider a CAPTCHA, or cleaning up logos not attached to a listing |
| 4 | Access Grants no longer gate anything (see §9) | directory pages | Product decision: re-enable or remove the grant UI |
| 5 | `GET /api/admin/audit` is not used by the UI (the audit page queries Prisma directly) | `src/app/api/admin/audit/route.ts` | Delete it or use it |
| 6 | Settings page URL still loads for Admins (link is hidden; saving is refused) | `src/app/admin/settings/page.tsx` | Redirect non-Super Admins server-side |
| 7 | Role changes are logged as `GRANT_ACCESS` (no dedicated enum value) | `api/admin/users` | Add `CHANGE_ROLE` to `AuditAction` |
| 8 | Edit tokens never expire and can’t be rotated/resent | `Listing.editToken` | Add “resend edit link” in admin; optional expiry |
| 9 | No migration history (`db push` only) | `prisma/` | Baseline migrations (§14.2) |
| 10 | Rate limiting silently disabled without Upstash; `x-forwarded-for` used as identity | `src/lib/rate-limit.ts` | Make Upstash mandatory in production |
| 11 | Directory filter lists cities/states via `DISTINCT` on every request; search uses `ILIKE` | `src/app/directory/page.tsx` | Cache, or add Postgres full-text/trigram index as data grows |
| 12 | Branding strings hard-coded in several places | home footer, submit, login, directory, admin sidebar, emails | Use `activeTheme` everywhere |
| 13 | Email templates use the old amber colour (`#D97706`) not the green theme | `src/lib/email.ts` | Restyle |
| 14 | Audit log grows on every directory view by signed-in users | `directory/*` | Fine at current scale; 90-day cleanup keeps it bounded |
| 15 | Directory pages aren’t rate-limited, so the public part (name, category, phone) can be scraped page by page | `directory/*` | Apply `getDirectoryRateLimiter()` (already defined in `lib/rate-limit.ts`) in middleware or the pages |
| 16 | No privacy policy, terms or contact page, and the rejection email says “contact us” without saying how | `src/app/`, `lib/email.ts` | Add them before launch (§2.8) |
| 17 | No error monitoring; errors only appear in Vercel logs | — | Add Sentry or similar |
| 18 | No `sitemap.xml`, `robots.txt` or per-page metadata for search engines | `src/app/` | Add `app/sitemap.ts`, `app/robots.ts`, `generateMetadata` on listing pages |

---

## 19. Roadmap

See `ROADMAP.md` for the full list. Highlights:

- **Quick wins:** admin email notification on new submissions; “resend edit link”; bulk approve; home-page search teaser.
- **Growth:** printable/PDF directory (for the physical yellow-pages book); public per-listing pages for SEO; listing expiry & renewal emails; view analytics.
- **Monetisation:** `featured` flag + Stripe for paid featured/premium tiers (suggested $49/$99 per year from year 2); sponsored categories; print edition ads; white-label for other communities (the `NEXT_PUBLIC_THEME` mechanism is the starting point).

---

## 20. Reference documents

| File | Contents |
|---|---|
| `US-Bangladesh-Yellow-Pages-2026-Design.md` / `.pdf` | Original system design: budget, features, security model, schema, routes, phases. Some details have since changed (public directory, extra listing fields, Super Admin, theming) — this handover guide reflects the current code. |
| `ROADMAP.md` | Improvement and monetisation ideas |
| `.env.example` | Environment variable template |
| `LICENSE` | MIT licence |

### Commit history highlights

| Commit | Change |
|---|---|
| `aa70f8b` | Initial working implementation |
| `b5cb06e` | Switch to Supabase connection pooler |
| `c72bf61` | SUPER_ADMIN role |
| `b496e73` | Category management UI |
| `f3dbc66` | Extended business fields, Vitest |
| `7970e5c` | Admin inline edit |
| `5f4d7ba` | Directory opened to public with limited info |
| `870f8b8` | Dark green theme + admin theme customisation |
| `9d4143f` | Home page hero redesign |
| `51e3238` | Fix connection pool exhaustion (pgbouncer + `directUrl`) |
