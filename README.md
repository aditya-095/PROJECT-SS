# Side Street — Budget-Friendly Rental Home Discovery Platform

A full-stack Next.js + TypeScript + PostgreSQL (Prisma) platform that connects tenants and property owners directly—with transparent upfront costs, 15-day owner-confirmed availability, server-enforced gender rules, and 24-hour booking requests.

## Tech Stack
- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4
- **Backend:** Next.js API Routes, Zod validation
- **Database:** PostgreSQL (Neon) + Prisma ORM
- **Auth:** JWT (`jose`) in `httpOnly` cookies + `bcryptjs`
- **Email:** Nodemailer (SMTP with automatic console-preview fallback in dev)
- **Testing:** Vitest
- **Hosting:** Vercel + Neon

## Local Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in `DATABASE_URL` (Neon PostgreSQL connection string) and `JWT_SECRET`.
3. Install dependencies, push schema, and start the dev server:
   ```bash
   npm install
   npx prisma db push
   npm run dev
   ```
4. *(Optional)* Seed sample listings & demo accounts:
   ```bash
   npm run db:seed
   ```
   Demo credentials created by the seed script (password: `Password@123`):
   - Owner: `owner.demo@sidestreet.local`
   - Tenant (Boys): `tenant.boys@sidestreet.local`
   - Tenant (Girls): `tenant.girls@sidestreet.local`

## Deploying to GitHub & Vercel
1. Push this repository to GitHub (`.env` is gitignored automatically).
2. Import the repository in Vercel and configure these **Environment Variables**:
   - `DATABASE_URL` — Neon pooler URL with `?sslmode=require&pgbouncer=true&connect_timeout=60&pool_timeout=60&connection_limit=10`
   - `JWT_SECRET` — Strong random string (32+ chars)
   - `NEXT_PUBLIC_APP_URL` — Your production URL (e.g. `https://side-street.vercel.app`)
   - `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — For live booking emails
3. Deploy! (`npm run build` runs `prisma generate && next build --webpack`).

## Phase Progress
- [x] **Phase 1:** Project setup, editorial UI design system, full Prisma schema, JWT cookie auth (`/api/auth/*`), login/signup pages, role-protected dashboard shells.
- [x] **Phase 2:** Owner listings CRUD (whole house & hostel beds) + 15-day availability confirmation + device/URL photo support.
- [x] **Phase 3:** Live search, multi-filter sidebar, sorting, and listing detail page with full cost breakdown.
- [x] **Phase 4:** Booking engine (gender rule, 1 active booking per tenant, 24h expiry, atomic confirmation), Nodemailer single-use Confirm/Decline links, and Tenant/Owner dashboards with mutual contact reveal.
- [x] **Phase 5:** Automated Vitest rule tests, idempotent database seed script (`npm run db:seed`), mobile drawer & error-boundary polish, and Vercel deployment docs.
