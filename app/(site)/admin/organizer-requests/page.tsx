import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { getCurrentAdmin } from "@/lib/account/admin";
import { listOrganizerRequests } from "@/lib/account/organizer-requests";
import SettingsShell from "@/components/settings/SettingsShell";
import ReviewForm from "./ReviewForm";
import { DEFAULT_TIME_ZONE } from "@/lib/location/caribbean";

export const metadata = { title: "Organizer requests" };

const STATUS_STYLE = {
  PENDING: "bg-accent-soft text-neutral-900",
  APPROVED: "bg-brand-soft text-brand",
  REJECTED: "bg-red-50 text-red-800",
} as const;
const STATUS_LABEL = { PENDING: "Waiting for review", APPROVED: "Approved", REJECTED: "Declined" } as const;

const when = (d: Date) =>
  d.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: DEFAULT_TIME_ZONE });

// Admin only (ADMIN_EMAILS, by default jessekistow@gmail.com). Everyone else gets a 404.
async function Requests() {
  const admin = await getCurrentAdmin();
  if (!admin) notFound();
  await connection();
  const requests = await listOrganizerRequests();
  const pending = requests.filter((r) => r.status === "PENDING").length;

  return (
    <SettingsShell
      eyebrow="ADMIN"
      title="Organizer requests"
      description={`${pending} waiting for review. Approving lets that account switch to the organizer view; declining emails them your note.`}
    >
      {requests.length === 0 ? (
        <p className="rounded-[20px] border border-zinc-200 bg-white p-7 text-sm text-zinc-600">No requests yet.</p>
      ) : (
        <ul className="flex flex-col gap-5">
          {requests.map((r) => (
            <li key={r.id} id={`request-${r.id}`} className="scroll-mt-24 rounded-[20px] border border-zinc-200 bg-white p-6 sm:p-7">
              <article aria-labelledby={`request-${r.id}-title`}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 id={`request-${r.id}-title`} className="text-lg font-extrabold text-neutral-800">
                      {r.organizationName}
                    </h2>
                    <p className="mt-1 text-sm text-zinc-600">
                      {r.user.name} · {r.user.email} · sent {when(r.createdAt)}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1.5 text-xs font-bold ${STATUS_STYLE[r.status]}`}>{STATUS_LABEL[r.status]}</span>
                </div>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-[10rem_1fr]">
                  <dt className="font-semibold text-neutral-800">Events they&apos;ll host</dt>
                  <dd className="whitespace-pre-line text-zinc-700">{r.eventTypes}</dd>
                  <dt className="font-semibold text-neutral-800">Website</dt>
                  <dd className="text-zinc-700">
                    {r.website ? (
                      <a href={r.website} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-brand underline">
                        {r.website}
                        <span className="sr-only"> (opens in a new tab)</span>
                      </a>
                    ) : (
                      "None given"
                    )}
                  </dd>
                  {r.message && (
                    <>
                      <dt className="font-semibold text-neutral-800">Message</dt>
                      <dd className="whitespace-pre-line text-zinc-700">{r.message}</dd>
                    </>
                  )}
                  {r.reviewedAt && (
                    <>
                      <dt className="font-semibold text-neutral-800">Reviewed</dt>
                      <dd className="text-zinc-700">
                        {when(r.reviewedAt)}
                        {r.reviewedBy ? ` by ${r.reviewedBy.name}` : ""}
                        {r.reviewNote ? `: “${r.reviewNote}”` : ""}
                      </dd>
                    </>
                  )}
                </dl>
                {r.status === "PENDING" && <ReviewForm id={r.id} name={r.user.name} />}
              </article>
            </li>
          ))}
        </ul>
      )}
    </SettingsShell>
  );
}

export default function OrganizerRequestsPage() {
  return (
    <Suspense fallback={<p className="px-4 py-12 text-center text-sm text-zinc-600">Loading requests…</p>}>
      <Requests />
    </Suspense>
  );
}
