// lib/demo/mode.ts
// Public demo switch. Set NEXT_PUBLIC_DEMO_MODE=true in Vercel to show the demo banner
// and to refuse live Stripe keys, so nobody can be charged real money on the demo.
// NEXT_PUBLIC_ vars are baked in at build time: redeploy after changing it.
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export const DEMO_TEST_CARD = "4242 4242 4242 4242";
