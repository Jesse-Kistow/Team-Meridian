// lib/stripe.ts
// One shared Stripe client. Server-side only: never import this into a "use client" file.
// Created on first use, not at import, so `next build` works without STRIPE_SECRET_KEY
// (the build loads route modules such as the webhook to read their config).
import Stripe from "stripe";
import { DEMO_MODE } from "@/lib/demo/mode";

let client: Stripe | null = null;

function getStripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set. Add it to your .env file and restart the dev server.");
    // The public demo must never take real payments
    if (DEMO_MODE && !/^(sk|rk)_test_/.test(key)) {
      throw new Error("NEXT_PUBLIC_DEMO_MODE is on, so STRIPE_SECRET_KEY must be a test key (sk_test_...).");
    }
    client = new Stripe(key);
  }
  return client;
}

export const stripe = new Proxy({} as Stripe, {
  get: (_target, property) => Reflect.get(getStripe(), property),
});
