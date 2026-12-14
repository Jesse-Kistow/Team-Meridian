import "server-only";
import { getCurrentDbUser } from "@/lib/current-user";
import { isAdminEmail } from "./roles";

/** The signed-in user if their email is an admin address (ADMIN_EMAILS), otherwise null. */
export async function getCurrentAdmin() {
  const user = await getCurrentDbUser();
  return user && isAdminEmail(user.email) ? user : null;
}
