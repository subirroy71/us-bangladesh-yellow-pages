# Community Yellow Pages

A moderated business directory for diaspora communities, built for the
**US-Bangladesh Yellow Pages 2026**. Business owners submit listings without an
account, admins review them, and visitors search the directory. Contact
details are shown only to signed-in users.

**Stack:** Next.js 14 (App Router) · TypeScript · Tailwind + shadcn/ui ·
Prisma + PostgreSQL (Supabase) · Supabase Auth (Google) & Storage · Resend ·
Upstash Redis · Vercel

## Features

- 5-step public submission form with logo upload and an emailed private edit link
- Admin console: approve / reject / archive / edit listings, manage categories,
  manage users and roles, audit log
- Roles: Viewer, Admin, Super Admin
- Public directory with limited info for signed-out visitors; full details,
  per-user watermark and copy deterrents for signed-in users
- Rate limiting, audit logging with 90-day retention, themeable colours
  (`NEXT_PUBLIC_THEME` plus admin colour overrides)

## Quick start

```bash
npm install
cp .env.example .env.local   # fill in your Supabase, Resend and Upstash values
npm run db:push              # create tables
npm run db:seed              # load default categories
npm run dev                  # http://localhost:3000
```

You need a Supabase project with Google sign-in enabled and a **public**
storage bucket named `yellow-book`. After signing in once, make yourself a
Super Admin:

```sql
UPDATE user_profiles SET role = 'SUPER_ADMIN' WHERE email = 'you@example.com';
```

## Documentation

- [`docs/HANDOVER.md`](docs/HANDOVER.md): full developer guide and operations manual
  (architecture, environment variables, deployment, database, admin manual,
  troubleshooting, known issues)
- [`ROADMAP.md`](ROADMAP.md): planned improvements and monetisation ideas

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build (`prisma generate && next build`) |
| `npm run lint` | ESLint |
| `npm run test:run` | Unit tests (Vitest) |
| `npm run db:push` / `db:seed` / `db:studio` | Database schema, seed data, GUI |

## Security

Please report vulnerabilities privately through GitHub's
**Security → Report a vulnerability** form rather than opening a public issue.
Never commit `.env*` files; only `.env.example` belongs in the repo.

## License

[MIT](LICENSE) © 2026 Subir Roy
