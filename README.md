# LYME

LYME is a web app for finding, selling and managing tickets for events across the Caribbean. Organizers publish events and sell tickets; attendees discover events, buy tickets and check in at the door with a QR code.

Built by Team Meridian using Scrum (one-week sprints).

## Live demo

- **URL:** _<add the live demo URL here>_
- **Test logins:**
  - Attendee: _<email / how to sign in>_
  - Organizer (verified): _<email / how to sign in>_
  - Admin (reviews organizer requests): _<email / how to sign in>_
- **Test card for checkout:** `4242 4242 4242 4242`, any future expiry date, any CVC. Payments run in Stripe test mode, so no real money is charged.

## Features

**Accounts and roles**
- Sign in with Clerk (Google or email). Everyone starts as an **attendee**.
- An attendee can ask to become an **organizer**. An admin approves or rejects the request at `/admin/organizer-requests`.
- Only verified organizers can switch between the attendee and organizer views of the same account.
- Profile and account settings: details, notifications, privacy, and help pages for both roles.

**Caribbean events**
- Every event belongs to a Caribbean country or territory, and its times are shown in that country's time zone.
- Discover has an **All events / Events near me** switch. Location is turned into a country on the device, and only the country code is saved (in a cookie).

**Discover and event pages**
- Browse and search upcoming events, filter by category, date, price and city, and open an event page with its details and ticket tiers.

**Tickets**
- Checkout through Stripe (test mode). Tickets are held during checkout so a tier can't be oversold.
- **My tickets** lists a user's tickets, and each ticket has its own QR code.
- Event reminder emails are sent by a scheduled job (Vercel Cron).

**Organizer tools**
- Create and edit events (with a cover image), ticket tiers and categories.
- Dashboard with sales and attendance for each event.
- **QR check-in** at the door: scan the attendee's ticket with a phone camera. Door staff can be given access to check-in.
- Reward attendees with digital achievement badges.

**Demo mode**
- With `NEXT_PUBLIC_DEMO_MODE=true` the app shows a banner with the test card and refuses to run with live Stripe keys.
- `npm run seed:demo` adds six showcase events so Discover isn't empty, and `-- --remove` takes them away again.

## Tech stack

| Layer | Tool |
|---|---|
| App (frontend + backend) | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 |
| Sign-in | Clerk |
| Database | PostgreSQL on Neon |
| ORM | Prisma 7 (with the `@prisma/adapter-pg` driver adapter) |
| Payments | Stripe (test mode) |
| Email | Resend |
| File uploads | Vercel Blob (event cover images) |
| QR codes | `qrcode` (generate), `html5-qrcode` (scan) |
| Tests | Vitest |
| CI | GitHub Actions (lint, type check, tests) |
| Hosting | Vercel |

## Running it locally

You need Node.js 22 (LTS) or newer, Git, and a PostgreSQL database (a Neon branch works well). You also need test-mode keys for Clerk and Stripe.

1. Clone the repo and go into it:
   ```bash
   git clone https://github.com/Jesse-Kistow/Team-Meridian.git
   cd Team-Meridian
   ```
2. Create your environment files. Copy `.env.example` to `.env.local` (read by Next.js) and to `.env` (read by the Prisma CLI), then fill in the values. See [Environment variables](#environment-variables) below. Set `DATABASE_URL` before the next step, because installing runs `prisma generate`, which needs it.
3. Install the packages:
   ```bash
   npm install
   ```
4. Set up the database and the Prisma client:
   ```bash
   npx prisma migrate deploy   # apply all migrations
   npx prisma generate         # regenerate the Prisma client
   ```
5. Optional: add the showcase events:
   ```bash
   DEMO_SEED_ALLOW=true npm run seed:demo
   ```
6. Start the app:
   ```bash
   npm run dev
   ```
   Open http://localhost:3000. The health check at http://localhost:3000/api/health should return `{"ok":true}`.

After pulling changes to `prisma/schema.prisma`, run `npm install`, `npx prisma migrate deploy` and `npx prisma generate` again, then restart the dev server.

To turn paid test orders into tickets locally, Stripe has to reach the webhook at `/api/stripe/webhook`. The [Stripe CLI](https://docs.stripe.com/stripe-cli) can forward it: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

Deploying the public demo to Vercel is covered step by step in [docs/deploy-demo.md](docs/deploy-demo.md).

## Environment variables

Names only. Real values are never committed; `.env.example` lists them all with a short note on each.

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (Neon **direct** connection, host without `-pooler`) |
| `NEXT_PUBLIC_APP_URL` | Public URL of the app, used for Stripe return links |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Clerk sign-in |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Clerk page paths (`/sign-in`, `/sign-up`) |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe payments (test keys only) |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Sending email (optional) |
| `ADMIN_EMAILS` | Who can review organizer requests (comma-separated) |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Address shown on the help pages (optional) |
| `CRON_SECRET` | Protects the event reminder cron route |
| `NEXT_PUBLIC_DEMO_MODE` | `true` turns on demo mode |
| `BLOB_READ_WRITE_TOKEN` | Vercel Blob, for event cover uploads (added by Vercel) |
| `AUTH_SECRET` | Listed in `.env.example` but not used by the current code (Clerk handles sign-in) |
| `SEED_ALLOW`, `SEED_ATTENDEE_EMAIL`, `SEED_ORGANIZER_EMAIL` | Development seed script only, never set in production |
| `DEMO_SEED_ALLOW` | Set on the command line only when running `seed:demo` |

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Generate Next.js types and run the TypeScript check |
| `npx vitest run` | Run the tests |
| `npx prisma migrate deploy` | Apply new migrations (never resets data) |
| `npx prisma generate` | Regenerate the Prisma client |
| `npm run seed:demo` | Add (or with `-- --remove`, remove) the showcase events |

## Known limits

- **Payments are test-only.** Stripe runs in test mode, so only test cards work and no money moves. Prices are in USD. Organizer bank payouts (Stripe Connect) are not built; the payouts page asks organizers to contact support.
- **Email needs a Resend key.** Without `RESEND_API_KEY`, emails (organizer requests, reminders) are only written to the server log. Without a verified sender domain in `RESEND_FROM_EMAIL`, Resend only delivers to the Resend account owner's address.
- **Clerk uses development keys.** Sign-in works, but Clerk shows a "Development mode" badge and development instances have a user cap. A production Clerk instance needs a domain we own.

## Project structure

```
app/            Pages and API routes (Next.js App Router)
components/     Shared React components
lib/            Business logic and helpers, with their Vitest tests
prisma/         schema.prisma, migrations and seed scripts
docs/           Product backlog and the demo deploy guide
.github/        CI workflow and pull request template
```

## How we work

See [CONTRIBUTING.md](CONTRIBUTING.md) for branch names, pull request rules and our Scrum routine, and [docs/product-backlog.md](docs/product-backlog.md) for the sprint plan.

## Team

Team Meridian
