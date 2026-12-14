import { DEFAULT_ADMIN_EMAILS } from "./roles";

/** Where the Help & support pages send people. Set NEXT_PUBLIC_SUPPORT_EMAIL to change it. */
export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? DEFAULT_ADMIN_EMAILS[0];
