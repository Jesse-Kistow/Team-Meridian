import { savePayoutDetails } from "../_actions";
import OrganizerSettingsPage from "../OrganizerSettingsPage";
import { SettingsSection } from "@/components/settings/SettingsShell";
import SettingsForm from "@/components/settings/SettingsForm";
import { TextField } from "@/components/settings/fields";
import { formatMoney } from "@/components/organizer/format";
import { getOrganizerSales } from "@/lib/account/sales-data";
import { summarizeSales } from "@/lib/account/payouts";
import { SUPPORT_EMAIL } from "@/lib/account/support";

export const metadata = { title: "Payouts & billing" };

const day = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

export default function PayoutsPage() {
  return (
    <OrganizerSettingsPage
      title="Payouts & billing"
      description="Your ticket sales, payout details and order receipts."
      render={async (organizer) => {
        const rows = await getOrganizerSales(organizer.id);
        const summary = summarizeSales(rows);
        const stats = [
          { label: "Gross sales", value: formatMoney(summary.grossCents) },
          { label: "Refunded", value: formatMoney(summary.refundedCents) },
          { label: "Net sales", value: formatMoney(summary.netCents) },
          { label: "Tickets sold", value: summary.ticketsSold.toLocaleString("en-US") },
        ];
        return (
          <>
            <SettingsSection title="Sales overview" description="All paid orders across your events. Card payments are processed by Stripe.">
              <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {stats.map((s) => (
                  <div key={s.label} className="rounded-2xl bg-stone-100 p-4">
                    <dt className="text-xs font-semibold text-zinc-600">{s.label}</dt>
                    <dd className="mt-1 text-xl font-extrabold text-neutral-800">{s.value}</dd>
                  </div>
                ))}
              </dl>
              {summary.byEvent.length > 0 && (
                <div className="mt-6 overflow-x-auto">
                  <table className="w-full min-w-[28rem] text-left text-sm">
                    <caption className="sr-only">Sales by event</caption>
                    <thead>
                      <tr className="border-b border-zinc-200 text-xs text-zinc-600">
                        <th scope="col" className="py-2 pr-4 font-semibold">Event</th>
                        <th scope="col" className="py-2 pr-4 text-right font-semibold">Tickets</th>
                        <th scope="col" className="py-2 pr-4 text-right font-semibold">Refunded</th>
                        <th scope="col" className="py-2 text-right font-semibold">Net</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.byEvent.map((e) => (
                        <tr key={e.eventTitle} className="border-b border-zinc-100">
                          <th scope="row" className="py-3 pr-4 font-semibold text-neutral-800">{e.eventTitle}</th>
                          <td className="py-3 pr-4 text-right text-zinc-700">{e.ticketsSold}</td>
                          <td className="py-3 pr-4 text-right text-zinc-700">{formatMoney(e.refundedCents)}</td>
                          <td className="py-3 text-right font-semibold text-neutral-800">{formatMoney(e.paidCents)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </SettingsSection>

            <SettingsSection title="Payout details" description="Who we pay and where billing documents go.">
              <SettingsForm action={savePayoutDetails}>
                <TextField name="payoutLegalName" label="Legal name or business name" defaultValue={organizer.payoutLegalName} maxLength={120} autoComplete="organization" />
                <TextField name="billingEmail" label="Billing email" type="email" hint="Receipts and payout notices go here." defaultValue={organizer.billingEmail} maxLength={254} autoComplete="email" />
                <TextField name="payoutCountry" label="Country" defaultValue={organizer.payoutCountry} maxLength={60} autoComplete="country-name" />
              </SettingsForm>
              <div className="mt-6 rounded-2xl bg-stone-100 p-5 text-sm leading-6 text-zinc-700">
                <p className="font-bold text-neutral-800">Bank account</p>
                <p className="mt-1">
                  LYME never stores bank details. Connecting a bank account for automatic payouts isn&apos;t available yet; until it is, email{" "}
                  <a href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("Payout for " + (organizer.organizationName ?? organizer.name))}`} className="font-semibold text-brand underline underline-offset-2">
                    {SUPPORT_EMAIL}
                  </a>{" "}
                  to arrange a payout.
                </p>
              </div>
            </SettingsSection>

            <SettingsSection title="Orders and receipts" description="Your latest orders. Download all of them as a spreadsheet (CSV).">
              <a href="/api/organizer/sales" download className="inline-flex h-11 items-center rounded-xl border-2 border-brand px-5 text-sm font-bold text-brand hover:bg-brand-soft">
                Download all orders (CSV)
              </a>
              {rows.length === 0 ? (
                <p className="mt-4 text-sm text-zinc-600">No orders yet. They show up here once people buy tickets.</p>
              ) : (
                <ul className="mt-4 flex flex-col divide-y divide-zinc-200">
                  {rows.slice(0, 10).map((r) => (
                    <li key={r.orderId} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-neutral-800">{r.eventTitle}</p>
                        <p className="truncate text-xs text-zinc-600">
                          {day(r.createdAt)} · {r.buyerName} · {r.tickets} ticket{r.tickets === 1 ? "" : "s"}
                        </p>
                      </div>
                      <p className="font-semibold text-neutral-800">
                        {formatMoney(r.totalCents)}
                        {r.status === "REFUNDED" && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs text-red-800">Refunded</span>}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </SettingsSection>
          </>
        );
      }}
    />
  );
}
