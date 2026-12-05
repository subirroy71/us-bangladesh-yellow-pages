> **Historical document.** This is the original design from January 2026. The code has since changed (public directory with limited info, extra listing fields, Super Admin role, theming). For the current system, see [docs/HANDOVER.md](docs/HANDOVER.md).

# United States-Bangladesh Yellow Pages 2026
## System Design & Implementation Plan

**Version:** 1.0
**Date:** January 28, 2026
**Project:** Full-stack web application for the US-Bangladesh Yellow Pages 2026 business directory

---

## 1. Executive Summary

This document outlines the design and implementation plan for a web-based business directory platform replacing the existing Google Form. The platform enables Bangladeshi and Bangladesh-origin businesses, professionals, and organizations in the United States to register their listings for inclusion in the Yellow Pages 2026 directory.

**Key capabilities:**
- Public multi-step submission form (no account required)
- Admin dashboard for reviewing, approving, and managing listings
- Fully restricted directory — viewable only by users granted access by an admin
- Comprehensive audit journal logging every system action
- Data protection measures preventing unauthorized download or scraping
- Monthly operating cost under $30

---

## 2. Monthly Operating Budget

| Service | Plan | Monthly Cost | Purpose |
|---------|------|:------------:|---------|
| Vercel | Pro | $20 | Next.js hosting, edge functions, cron jobs |
| Supabase | Free | $0 | PostgreSQL database, Google OAuth, file storage (1GB) |
| Resend | Free | $0 | Transactional emails (3,000/month) |
| Upstash | Free | $0 | Redis for rate limiting (10K commands/day) |
| **Total** | | **$20/month** | |

---

## 3. Technology Stack

| Layer | Technology | Rationale |
|-------|-----------|-----------|
| Framework | Next.js 14 (App Router) + TypeScript | Server-side rendering, API routes, middleware |
| UI Components | Tailwind CSS + shadcn/ui | Modern, accessible, customizable component library |
| Database | PostgreSQL (Supabase) | Relational data, full-text search, robust indexing |
| ORM | Prisma | Type-safe database access, schema migrations |
| Authentication | Supabase Auth (Google OAuth) | Built-in OAuth providers, session management |
| File Storage | Supabase Storage | Logo uploads, 1GB free tier |
| Email | Resend | Transactional emails with React Email templates |
| Rate Limiting | Upstash Redis | Distributed rate limiting for serverless environment |
| Form Validation | Zod + React Hook Form | Schema-based validation shared between client and server |
| State Management | Zustand | Lightweight store for multi-step form state |

---

## 4. Core Features

### 4.1 Public Submission Form (`/submit`)

A 5-step wizard for businesses to submit their directory listing without creating an account.

| Step | Fields | Validation |
|------|--------|------------|
| 1. Business Info | Company name, first/last name, Bengali name, designation, category | Required: company name, names, designation, category |
| 2. Contact Info | Office phone, cell phone, email, website | Required: cell phone, email. Website validated if provided |
| 3. Address | Address 1/2, city, state (dropdown), ZIP, country | Required: address1, city, state, ZIP. ZIP format: 5 or 5+4 digits |
| 4. Logo Upload | Company logo image | Optional. Max 2MB, JPG/PNG/WebP only |
| 5. Review & Submit | Read-only summary of all fields | All previous validations must pass |

**Post-submission flow:**
1. Listing saved with status `PENDING`
2. Edit token (32-character random string) generated
3. Confirmation email sent to submitter with edit link
4. Admin notified of new submission

**Designation options:** Chairman, CEO, President, Secretary, Director, Manager, Founder, Partner, Others

**Categories:** 70+ categories organized into 12 groups (see Section 7)

### 4.2 Admin Dashboard (`/admin`)

Accessible only to users with the `ADMIN` role (assigned via environment variable `ADMIN_EMAILS` or promoted by another admin). Authentication via Google OAuth.

#### Dashboard Overview (`/admin`)
- Stat cards: pending, approved, rejected, archived listing counts
- Total users with active access grants
- 5 most recent pending submissions
- Recent audit events

#### Listings Manager (`/admin/listings`)
- Server-side paginated table of all listings
- Filter by status: PENDING, APPROVED, REJECTED, ARCHIVED
- Search by company name, contact name, city
- Sort by date submitted, company name, status
- Row actions: View Details, Approve, Reject (with note), Archive
- Approval sends notification email to submitter
- Rejection includes admin note explaining reason

#### User Access Manager (`/admin/users`)
- Table of all registered users (those who have logged in via Google)
- For each user: email, display name, role, access status, granted by, expiry date
- **Grant Access**: Select user, set optional expiry date, add reason
- **Revoke Access**: Immediately deactivates the access grant
- **Promote/Demote Admin**: Change user role (existing users only)

**Access grant workflow:**
1. User visits the site and logs in with Google OAuth (creates their profile)
2. Admin finds the user in the Users table
3. Admin clicks "Grant Access" — sets optional expiry and reason
4. User receives email notification of access grant
5. User can now browse the directory

#### Audit Journal (`/admin/audit`)
- Server-side paginated table of ALL system events
- Filter by: action type, actor email, date range, resource type
- Search by actor email
- Expandable rows showing full metadata JSON
- **No export or download functionality** (enforces data protection)

### 4.3 Restricted Directory (`/directory`)

The directory is **fully restricted**. Only users who have been explicitly granted access by an admin can view any listings.

#### Browse Page (`/directory`)
- Server-side search across company name, contact name, city
- Filter by category group, category, and US state
- Server-side pagination with fixed page size of 20 (not configurable by user)
- Listing cards showing: company name, category, city/state, logo thumbnail
- Every page view logged to audit journal

#### Listing Detail (`/directory/[id]`)
- Full business details: company info, contact info, address, logo
- Viewer identity watermark overlay (see Section 5.2)
- Every detail view logged to audit journal with listing ID

#### Access Denied Page (`/access-denied`)
- Shown when authenticated user lacks an active access grant
- Explains that directory access requires admin approval
- Provides contact information

### 4.4 Edit via Token (`/edit/[token]`)

- Submitters receive an edit link via email after submission
- Link loads the same 5-step form pre-populated with existing data
- On save: listing status resets to `PENDING` (requires re-approval)
- Audit log entry created for every edit

---

## 5. Security & Data Protection

### 5.1 Authentication & Authorization

**Defense-in-depth architecture:**
- Next.js middleware handles session refresh and login redirects
- Server Components and API routes independently verify authorization
- Authorization is never trusted from middleware alone (per CVE-2025-29927 guidance)

**Role-based access:**
| Role | Can Access |
|------|-----------|
| Anonymous | Landing page, submission form, edit-via-token |
| VIEWER (with active grant) | Directory browse and detail pages |
| ADMIN | All of the above + admin dashboard |

**Auth helpers (used in every protected route):**
- `requireAuth()` — redirects to login if unauthenticated
- `requireAdmin()` — redirects if not ADMIN role
- `requireDirectoryAccess()` — redirects if no active, non-expired access grant

### 5.2 Data Protection Measures

| Measure | Implementation |
|---------|---------------|
| No download/export | No CSV, Excel, or PDF export buttons anywhere in the application |
| No bulk API endpoints | API returns max 20 listings per request, no `/all` endpoint |
| Server-side pagination | Page size fixed at 20, not configurable by client |
| No client-side data state | Directory pages are Server Components; no React Query/SWR caching |
| Rate limiting | 30 req/min API, 60 req/min directory, 5 submissions/hour per IP |
| Anti-iframe | `X-Frame-Options: DENY` and CSP `frame-ancestors 'none'` |
| Anti-copy CSS | `user-select: none` on directory content |
| Anti-print | Print media query hides all content |
| Right-click deterrent | Context menu disabled with toast warning |
| Viewer watermark | Diagonal semi-transparent overlay repeating viewer's name and email |
| Identity footer | Fixed bottom bar showing "Licensed access: name (email) | timestamp" |
| Audit trail | Every view, search, and action logged with actor identity, IP, user-agent |

### 5.3 Watermark Implementation

Every directory page displays a non-interactive overlay containing the authenticated viewer's name and email address. The watermark:
- Renders diagonally at 45 degrees across the entire viewport
- Uses very low opacity (4%) to remain readable but non-obstructive
- Is applied via CSS `pointer-events: none` so it doesn't interfere with interaction
- Includes a fixed bottom bar showing the viewer's identity and current timestamp
- Serves as both a deterrent and a forensic identifier if screenshots are shared

### 5.4 Rate Limiting

| Context | Limit | Window |
|---------|-------|--------|
| API routes | 30 requests | 60 seconds per user |
| Directory pages | 60 requests | 60 seconds per user |
| Form submissions | 5 submissions | 1 hour per IP |

Implemented via Upstash Redis (distributed, works across serverless instances).

---

## 6. Audit Journal System

### 6.1 Logged Actions

Every action in the system creates an audit log entry with the following fields:

| Field | Description |
|-------|-------------|
| `actorId` | Supabase Auth user ID (null for anonymous submissions) |
| `actorEmail` | Actor's email address |
| `actorRole` | ADMIN, VIEWER, or null |
| `action` | Action type (see table below) |
| `resourceType` | "listing", "user", "access_grant" |
| `resourceId` | ID of the affected resource |
| `ipAddress` | Client IP from `x-forwarded-for` header |
| `userAgent` | Client user-agent string |
| `metadata` | JSON object with action-specific details |
| `createdAt` | UTC timestamp |

### 6.2 Action Types

| Action | Trigger | Metadata |
|--------|---------|----------|
| `SUBMIT_LISTING` | Public form submission | Company name |
| `EDIT_LISTING` | Edit via token | Changed fields |
| `VIEW_DIRECTORY` | Directory page load | Page number, filters, result count |
| `VIEW_LISTING_DETAIL` | Listing detail page | Company name, listing ID |
| `SEARCH` | Directory search | Query string, filters, result count |
| `APPROVE_LISTING` | Admin approves listing | Listing ID, company name |
| `REJECT_LISTING` | Admin rejects listing | Listing ID, rejection note |
| `ARCHIVE_LISTING` | Admin archives listing | Listing ID |
| `GRANT_ACCESS` | Admin grants directory access | Granted-to email, expiry, reason |
| `REVOKE_ACCESS` | Admin revokes access | Revoked user email |
| `LOGIN` | User logs in via Google OAuth | — |
| `LOGOUT` | User logs out | — |
| `VIEW_ADMIN_DASHBOARD` | Admin views dashboard | — |
| `VIEW_AUDIT_LOG` | Admin views audit log | Filters applied |
| `EXPORT_ATTEMPT_BLOCKED` | Any blocked export/scraping attempt | Details of attempt |

### 6.3 Retention Policy

- Detailed logs retained for 90 days
- Weekly Vercel cron job archives and cleans up older entries
- Keeps the database within Supabase free tier's 500MB limit

### 6.4 Design Principle

Audit logging is wrapped in try/catch — logging failures never break user-facing operations. The audit system is critical but not at the cost of application availability.

---

## 7. Category System

70+ business categories organized into 12 groups for easier navigation:

| Group | Categories |
|-------|-----------|
| **Food & Dining** | Bangladeshi Restaurant, Indian Restaurant, Catering Service, Grocery Store, Halal Meat Shop, Bakery, Sweet Shop, Food Truck |
| **Healthcare** | Physician/Doctor, Dentist, Pharmacy, Mental Health Counselor, Optometrist, Physical Therapist, Home Health Care, Medical Lab/Diagnostic |
| **Professional Services** | Attorney/Lawyer, Accountant/CPA, Tax Preparer, Insurance Agent, Financial Advisor, Real Estate Agent, Mortgage Broker, Notary Public, Immigration Consultant, Translator/Interpreter |
| **Technology & IT** | Software Development, Web Design/Development, IT Support/Consulting, Mobile App Development, Cybersecurity, Data Analytics |
| **Retail & Shopping** | Clothing/Fashion, Jewelry Store, Electronics Store, Furniture Store, Gift Shop, Bookstore |
| **Beauty & Wellness** | Beauty Salon, Barber Shop, Spa/Massage, Gym/Fitness Center, Yoga Studio |
| **Education & Tutoring** | Tutoring Service, Driving School, Language School, Music/Art School, Test Preparation, Daycare/Childcare |
| **Home & Maintenance** | Plumber, Electrician, HVAC/AC Repair, Cleaning Service, Landscaping, Painting, Roofing, General Contractor, Handyman |
| **Transportation** | Taxi/Car Service, Moving Company, Shipping/Cargo, Auto Repair/Mechanic, Driving Service, Travel Agency |
| **Media & Events** | Photography/Videography, Event Planning, DJ/Entertainment, Printing/Graphics, Newspaper/Media, Advertising/Marketing |
| **Religious & Community** | Mosque/Islamic Center, Community Organization, Non-Profit Organization, Cultural Association |
| **Other Services** | Money Transfer/Remittance, Phone/SIM Card Service, Tailor/Alteration, Laundry/Dry Cleaning, Funeral Service, Other |

Categories are rendered in a searchable grouped dropdown component. Users can type to filter across all groups.

---

## 8. Database Schema

### 8.1 Entity Relationship Overview

```
CategoryGroup (1) ──── (*) Category (1) ──── (*) Listing
                                                    │
UserProfile (1) ──── (*) AccessGrant (*) ──── (1) UserProfile
     │                     (grantedTo)              (grantedBy)
     │
     └──── referenced by AuditLog (no FK)
```

### 8.2 Models

**CategoryGroup** — Groups related categories together
- `id`, `name` (unique), `sortOrder`, `createdAt`, `updatedAt`

**Category** — Individual business category
- `id`, `name`, `slug` (unique), `groupId` (FK → CategoryGroup), `sortOrder`

**Listing** — A business directory entry
- Business: `companyName`, `lastName`, `firstName`, `bengaliName`, `designation`
- Category: `categoryId` (FK → Category)
- Contact: `officeTel`, `cellNo`, `email`, `website`
- Address: `address1`, `address2`, `city`, `state`, `zip`, `country`
- Logo: `logoUrl`, `logoPath`
- Status: `status` (PENDING | APPROVED | REJECTED | ARCHIVED)
- Edit: `editToken` (unique, 32-char), `editTokenExpiry`
- Review: `reviewedBy`, `reviewedAt`, `reviewNote`
- Indexes on: `status`, `categoryId`, `city`, `state`, `companyName`, `editToken`

**UserProfile** — Synced from Supabase Auth on login
- `id` (Supabase Auth user ID), `email`, `displayName`, `avatarUrl`, `role` (ADMIN | VIEWER)

**AccessGrant** — Records admin granting directory access to a user
- `grantedToId` (FK → UserProfile), `grantedById` (FK → UserProfile)
- `isActive`, `expiresAt`, `reason`
- `revokedAt`, `revokedById`
- Index on: `[grantedToId, isActive]`, `[expiresAt]`

**AuditLog** — Immutable record of every system action
- `actorId`, `actorEmail`, `actorRole`
- `action` (enum of 16 types), `resourceType`, `resourceId`
- `ipAddress`, `userAgent`, `metadata` (JSON)
- `createdAt`
- Indexes on: `actorId`, `action`, `[resourceType, resourceId]`, `createdAt`

---

## 9. Application Routes & Project Structure

### 9.1 Route Map

| Route | Access | Purpose |
|-------|--------|---------|
| `/` | Public | Landing page with CTAs |
| `/submit` | Public | 5-step submission form |
| `/submit/success` | Public | Submission confirmation |
| `/edit/[token]` | Public (token-based) | Edit listing via emailed link |
| `/auth/login` | Public | Google OAuth login page |
| `/auth/callback` | Public | OAuth callback handler |
| `/access-denied` | Authenticated | Shown when user lacks access grant |
| `/directory` | Viewer/Admin | Browse approved listings |
| `/directory/[id]` | Viewer/Admin | Listing detail page |
| `/admin` | Admin only | Dashboard overview |
| `/admin/listings` | Admin only | Manage listings |
| `/admin/users` | Admin only | Manage access grants |
| `/admin/audit` | Admin only | View audit journal |

### 9.2 API Routes

| Endpoint | Method | Access | Purpose |
|----------|--------|--------|---------|
| `/api/listings` | POST | Public | Submit new listing |
| `/api/listings/edit/[token]` | GET, PATCH | Public (token) | Fetch/update listing by edit token |
| `/api/upload` | POST | Public | Upload logo image |
| `/api/admin/listings` | PATCH | Admin | Approve/reject/archive listing |
| `/api/admin/users` | POST, DELETE | Admin | Grant/revoke access |
| `/api/admin/audit` | GET | Admin | Query audit logs |
| `/api/cron/cleanup` | GET | Cron (Vercel) | Weekly audit log cleanup |

### 9.3 Project Structure

```
yellow-book/
├── prisma/
│   ├── schema.prisma                    # Database schema (6 models, 3 enums)
│   └── seed.ts                          # Seed 70+ categories in 12 groups
├── src/
│   ├── app/
│   │   ├── layout.tsx                   # Root layout with global providers
│   │   ├── page.tsx                     # Landing page
│   │   ├── globals.css                  # Tailwind + anti-copy CSS
│   │   ├── submit/
│   │   │   ├── page.tsx                 # Multi-step submission form
│   │   │   └── success/page.tsx         # Confirmation page
│   │   ├── edit/[token]/page.tsx        # Edit listing via token
│   │   ├── access-denied/page.tsx       # Access denied message
│   │   ├── auth/
│   │   │   ├── login/page.tsx           # Google OAuth login
│   │   │   └── callback/route.ts        # OAuth callback + user upsert
│   │   ├── directory/
│   │   │   ├── page.tsx                 # Browse listings (restricted)
│   │   │   ├── [id]/page.tsx            # Listing detail (restricted)
│   │   │   └── loading.tsx              # Skeleton loading state
│   │   ├── admin/
│   │   │   ├── layout.tsx               # Admin auth guard wrapper
│   │   │   ├── page.tsx                 # Dashboard with stats
│   │   │   ├── listings/page.tsx        # Manage all listings
│   │   │   ├── users/page.tsx           # Manage access grants
│   │   │   └── audit/page.tsx           # View audit journal
│   │   └── api/
│   │       ├── listings/route.ts
│   │       ├── listings/edit/[token]/route.ts
│   │       ├── upload/route.ts
│   │       ├── admin/listings/route.ts
│   │       ├── admin/users/route.ts
│   │       ├── admin/audit/route.ts
│   │       └── cron/cleanup/route.ts
│   ├── components/
│   │   ├── ui/                          # shadcn/ui components
│   │   ├── forms/
│   │   │   ├── submit-form.tsx          # Multi-step form wrapper
│   │   │   ├── step-business-info.tsx   # Step 1
│   │   │   ├── step-contact-info.tsx    # Step 2
│   │   │   ├── step-address.tsx         # Step 3
│   │   │   ├── step-logo-upload.tsx     # Step 4
│   │   │   ├── step-review.tsx          # Step 5
│   │   │   └── category-select.tsx      # Searchable grouped dropdown
│   │   ├── directory/
│   │   │   ├── listing-card.tsx         # Listing card component
│   │   │   ├── listing-detail.tsx       # Full listing view
│   │   │   ├── search-bar.tsx           # Search input
│   │   │   ├── category-filter.tsx      # Category filter dropdown
│   │   │   ├── watermark.tsx            # Viewer identity watermark
│   │   │   └── anti-copy-wrapper.tsx    # Right-click/copy deterrent
│   │   ├── admin/
│   │   │   ├── listing-review.tsx       # Listing review modal
│   │   │   ├── access-grant-form.tsx    # Grant access dialog
│   │   │   ├── audit-table.tsx          # Audit log table
│   │   │   └── stats-cards.tsx          # Dashboard stat cards
│   │   └── layout/
│   │       ├── header.tsx
│   │       ├── footer.tsx
│   │       └── sidebar.tsx              # Admin sidebar navigation
│   ├── lib/
│   │   ├── prisma.ts                    # Prisma client singleton
│   │   ├── supabase/
│   │   │   ├── client.ts               # Browser Supabase client
│   │   │   ├── server.ts               # Server Supabase client
│   │   │   └── middleware.ts            # Middleware Supabase client
│   │   ├── auth.ts                      # Auth helper functions
│   │   ├── audit.ts                     # Audit logging utility
│   │   ├── validations.ts              # Zod schemas for all forms
│   │   ├── email.ts                     # Resend email functions
│   │   ├── rate-limit.ts               # Upstash rate limiter
│   │   ├── categories.ts               # Category definitions
│   │   ├── constants.ts                # App constants
│   │   └── utils.ts                    # General utilities
│   ├── stores/
│   │   └── form-store.ts               # Zustand store for multi-step form
│   ├── types/
│   │   └── index.ts                    # TypeScript type definitions
│   └── middleware.ts                    # Next.js middleware (session, redirects, rate limit)
├── vercel.json                          # Cron job configuration
├── .env.local                           # Environment variables (not committed)
├── .env.example                         # Template for environment variables
├── next.config.js                       # Security headers, source map config
├── tailwind.config.ts
├── tsconfig.json
└── package.json
```

---

## 10. Email Notifications

| Email | Trigger | Recipient |
|-------|---------|-----------|
| Edit Token | Listing submitted | Submitter |
| Listing Approved | Admin approves | Submitter |
| Listing Rejected | Admin rejects (with note) | Submitter |
| Access Granted | Admin grants directory access | Granted user |
| Access Revoked | Admin revokes access | Revoked user |

All emails sent via Resend (3,000/month free tier). Sender: `noreply@yourdomain.com` (requires domain verification in Resend).

---

## 11. Implementation Phases

| Phase | Scope | Depends On |
|-------|-------|------------|
| **0** | Project scaffold, install dependencies, environment setup | — |
| **1** | Prisma schema, database migrations, category seed data | Phase 0 |
| **2** | Google OAuth, user profiles, role-based auth helpers | Phase 1 |
| **3** | Multi-step submission form, logo upload, edit-via-token | Phase 1, 2 |
| **4** | Admin dashboard, listing management, access grants | Phase 2, 3 |
| **5** | Restricted directory, search, filters, watermark | Phase 2, 4 |
| **6** | Audit logging wired into all actions (built incrementally) | Phase 1 |
| **7** | Rate limiting, anti-scraping, security headers | Phase 5 |
| **8** | Email integration (edit tokens, notifications) | Phase 0 |
| **9** | Landing page, error states, loading states, deployment | All |

---

## 12. Environment Variables

```
# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# Prisma (Supabase PostgreSQL)
DATABASE_URL=
DIRECT_URL=

# Resend
RESEND_API_KEY=

# Upstash Redis
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Application
NEXT_PUBLIC_APP_URL=
ADMIN_EMAILS=admin1@gmail.com,admin2@gmail.com
```

---

## 13. Verification Checklist

- [ ] Submit a listing through all 5 form steps — verify PENDING status in database
- [ ] Receive edit token email — verify link works
- [ ] Edit listing via token — verify status resets to PENDING
- [ ] Login as admin via Google OAuth — verify ADMIN role assigned
- [ ] Approve a listing — verify status changes to APPROVED
- [ ] Reject a listing with note — verify status and note saved
- [ ] Grant access to a test user — verify AccessGrant created
- [ ] Login as test user — verify directory is accessible
- [ ] Browse directory — verify watermark shows test user's email
- [ ] Search directory — verify results and audit log entry
- [ ] View listing detail — verify full info shown and audit logged
- [ ] Revoke test user's access — verify directory becomes inaccessible
- [ ] Check audit journal — verify ALL above actions appear with correct details
- [ ] Send rapid requests — verify rate limiting blocks excessive traffic
- [ ] Access `/directory` without access grant — verify redirect to access-denied
- [ ] Access `/admin` as non-admin — verify redirect
- [ ] Access `/directory` unauthenticated — verify redirect to login
- [ ] Attempt right-click on directory — verify deterrent message
- [ ] Attempt print — verify blank output

---

*Document generated on January 28, 2026*
