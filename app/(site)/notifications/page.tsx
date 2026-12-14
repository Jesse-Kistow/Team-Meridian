import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentDbUser } from "@/lib/current-user";
import SettingsShell from "@/components/settings/SettingsShell";
import SettingsForm from "@/components/settings/SettingsForm";
import { markAllRead } from "./_actions";
import { DEFAULT_TIME_ZONE } from "@/lib/location/caribbean";

export const metadata = { title: "Notifications" };

const when = (d: Date) =>
  d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: DEFAULT_TIME_ZONE });

async function Inbox() {
  const me = await getCurrentDbUser();
  if (!me) redirect("/sign-in");
  await connection();
  const notifications = await prisma.notification.findMany({ where: { userId: me.id }, orderBy: { createdAt: "desc" }, take: 50 });
  const unread = notifications.filter((n) => !n.readAt).length;
  const settingsHref = me.role === "ORGANIZER" ? "/organizer/settings/notifications" : "/profile/settings/notifications";

  return (
    <SettingsShell
      eyebrow="INBOX"
      title="Notifications"
      description={unread ? `${unread} unread.` : "You're all caught up."}
      backHref={settingsHref}
      backLabel="Notification settings"
    >
      {unread > 0 && (
        <SettingsForm action={markAllRead} submitLabel="Mark all as read" className="flex flex-col gap-2" />
      )}
      {notifications.length === 0 ? (
        <p className="rounded-[20px] border border-zinc-200 bg-white p-7 text-sm text-zinc-600">No notifications yet.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-zinc-200 rounded-[20px] border border-zinc-200 bg-white">
          {notifications.map((n) => {
            const content = (
              <>
                <span className="flex items-center gap-2 text-sm font-bold text-neutral-800">
                  {!n.readAt && <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-accent" />}
                  {!n.readAt && <span className="sr-only">Unread: </span>}
                  {n.title}
                </span>
                {n.body && <span className="mt-1 block text-sm text-zinc-700">{n.body}</span>}
                <span className="mt-1 block text-xs text-zinc-600">{when(n.createdAt)}</span>
              </>
            );
            return (
              <li key={n.id}>
                {n.href ? (
                  <Link href={n.href} className="block rounded-[20px] p-5 hover:bg-stone-50">
                    {content}
                  </Link>
                ) : (
                  <div className="p-5">{content}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </SettingsShell>
  );
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12 text-center text-sm text-zinc-600">Loading…</p>}>
      <Inbox />
    </Suspense>
  );
}
