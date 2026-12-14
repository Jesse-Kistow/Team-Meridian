# Deploying the public demo

The public demo is the Vercel **Production** deployment of `main`. It uses the `main` Neon database,
Clerk for sign-in, and Stripe in **test mode**, so nobody is ever charged real money.

## 1. Code

Merge the Caribbean pull request (#35) first, then the demo pull request. Vercel builds `main` on its own.

## 2. Vercel environment variables (Settings → Environment Variables → Production)

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | `main` branch of the Neon project, **direct** connection string (host has no `-pooler`) |
| `NEXT_PUBLIC_APP_URL` | The demo's public URL, e.g. `https://<project>.vercel.app` (no trailing slash) |
| `NEXT_PUBLIC_DEMO_MODE` | `true` (demo banner with the test card; refuses live Stripe keys) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` | From Clerk (see step 4) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` / `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | `/sign-in` and `/sign-up` |
| `STRIPE_SECRET_KEY` | Stripe **test** secret key, `sk_test_...` |
| `STRIPE_WEBHOOK_SECRET` | `whsec_...` of the test-mode webhook from step 5 |
| `CRON_SECRET` | Any long random string (`openssl rand -hex 32`) |
| `ADMIN_EMAILS` | Who approves organizer requests, e.g. `jessekistow@gmail.com` |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Address shown on Help pages (optional, defaults to the first admin) |
| `BLOB_READ_WRITE_TOKEN` | Added by Vercel when you connect a Blob store (Storage → Create → Blob → connect to the project). Needed for event cover uploads |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Optional. Without them emails are only logged |

Never set `SEED_ALLOW` or `DEMO_SEED_ALLOW` in Vercel.

## 3. Database (run on your own computer, once per schema change)

Point your shell at the **main** database for these commands only, not your usual branch:

```bash
DATABASE_URL="<main direct connection string>" npx prisma migrate status
DATABASE_URL="<main direct connection string>" npx prisma migrate deploy
# Optional: six upcoming showcase events from "LYME Demo Events" so Discover isn't empty
DATABASE_URL="<main direct connection string>" DEMO_SEED_ALLOW=true npm run seed:demo
```

`migrate deploy` only applies new migrations, it never resets data. Never run `npm run seed`
(`prisma/seed.ts`) against `main`. Remove the showcase events later with
`... DEMO_SEED_ALLOW=true npm run seed:demo -- --remove`.

## 4. Clerk

- **Quick demo:** keep the development keys (`pk_test_` / `sk_test_`). Sign-in works on the `vercel.app`
  URL, but Clerk shows a "Development mode" badge and development instances are meant for testing
  (they have a user cap).
- **Real launch:** create a production instance in Clerk. It needs a domain you own (not `vercel.app`):
  add the domain in Vercel, add Clerk's DNS records, and set up your own Google OAuth client for
  Google sign-in. Then swap in the `pk_live_` / `sk_live_` keys and update `NEXT_PUBLIC_APP_URL`.

## 5. Stripe webhook (test mode)

Stripe Dashboard, test mode → Developers → Webhooks → Add endpoint:

- URL: `<NEXT_PUBLIC_APP_URL>/api/stripe/webhook`
- Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
  `checkout.session.async_payment_failed`, `checkout.session.expired`

Copy its signing secret into `STRIPE_WEBHOOK_SECRET`. Without it, paid orders never turn into tickets.

## 6. Redeploy and smoke test

Vercel → Deployments → latest Production → Redeploy (needed after changing env vars). Then:

1. `<url>/api/health` returns `{"ok":true}` (database reachable).
2. Discover shows events and the green demo banner.
3. Sign in with Google, buy a ticket with `4242 4242 4242 4242`, and check it appears in My tickets.
4. Request organizer access and approve it at `/admin/organizer-requests` from an admin account.
