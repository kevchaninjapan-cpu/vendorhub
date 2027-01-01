// src/app/(authenticated)/account/billing/page.tsx
//
// The seller's payments: one row per paid listing, with status, next
// payment, a Pay now button if a payment failed, and a link to Stripe's
// billing page for cards and invoices.

import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { PACKS } from "@/components/pricing/packs";
import { monthlyFeeText } from "@/lib/stripe/billing-rules";
import { notice, pillOutline, pillPrimary } from "@/components/account/styles";

export const dynamic = "force-dynamic";

type Row = {
  listing_id: string;
  pack_tier: string;
  status: string;
  current_period_end: string | null;
  pay_url: string | null;
  cancel_reason: string | null;
  monthly_amount?: number | null;
  listings: { headline: string | null; formatted_address: string | null; status: string } | null;
};

const STATUS: Record<string, { label: string; cls: string }> = {
  active: { label: "Active", cls: "bg-emerald-50 text-emerald-700" },
  trialing: { label: "Active", cls: "bg-emerald-50 text-emerald-700" },
  past_due: { label: "Payment failed - retrying", cls: "bg-amber-50 text-amber-800" },
  unpaid: { label: "Payment needed - listing hidden", cls: "bg-red-50 text-red-700" },
  canceled: { label: "Ended", cls: "bg-slate-100 text-slate-600" },
  incomplete: { label: "Payment not finished", cls: "bg-amber-50 text-amber-800" },
  incomplete_expired: { label: "Payment not finished", cls: "bg-slate-100 text-slate-600" },
  paused: { label: "Paused", cls: "bg-slate-100 text-slate-600" },
};

const nzDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland", day: "numeric", month: "long", year: "numeric" });

async function getSupabase() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch { /* ignore in RSC */ }
        },
      },
    },
  );
}

// Reads the fee each seller actually agreed to. Until the billing-amounts database
// change is applied, the column does not exist, so fall back to reading without it.
async function loadRows(supabase: Awaited<ReturnType<typeof getSupabase>>): Promise<Row[]> {
  const base = "listing_id, pack_tier, status, current_period_end, pay_url, cancel_reason, listings(headline, formatted_address, status)";
  const query = (columns: string) =>
    supabase.from("listing_billing").select(columns).neq("status", "checkout").order("created_at", { ascending: false });
  const first = await query(base + ", monthly_amount");
  if (!first.error) return (first.data ?? []) as unknown as Row[];
  const second = await query(base);
  return (second.data ?? []) as unknown as Row[];
}

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string; portal?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/signin?next=/account/billing");

  const rows = await loadRows(supabase);

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl">Billing</h1>
          <p className="mt-1 text-sm text-slate-600">Your listing packs and monthly fees. All prices include GST.</p>
        </div>
        {rows.length > 0 && (
          <form action="/api/stripe/portal" method="post">
            <button type="submit" className={pillOutline}>Cards and invoices</button>
          </form>
        )}
      </header>

      {sp.payment === "success" && (
        <div className={notice.info} role="status">
          <strong>Payment received, thank you.</strong> Your listing has been sent for review. We usually publish within one business day.
        </div>
      )}
      {sp.payment === "pending" && (
        <div className={notice.warning} role="status">
          We&apos;re still confirming your payment with Stripe. Refresh this page in a minute.
        </div>
      )}
      {sp.portal === "none" && (
        <div className={notice.warning} role="status">There&apos;s nothing to manage yet. Your billing details appear after your first payment.</div>
      )}
      {sp.portal === "error" && (
        <div className={notice.warning} role="status">We couldn&apos;t open the billing page just now. Please try again shortly.</div>
      )}

      {rows.length === 0 ? (
        <p className="rounded-2xl bg-surface p-6 text-sm text-slate-600 shadow-md">
          No payments yet. You pay when you submit a listing for review.
        </p>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => {
            const pack = PACKS.find((p) => p.id === r.pack_tier);
            const s = STATUS[r.status] ?? { label: r.status, cls: "bg-slate-100 text-slate-600" };
            const title = r.listings?.headline || r.listings?.formatted_address || "Your listing";
            const sold = r.listings?.status === "sold";
            const running = ["active", "trialing", "past_due"].includes(r.status);
            return (
              <li key={r.listing_id} className="space-y-3 rounded-2xl bg-surface p-6 shadow-md">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900">{title}</p>
                    <p className="text-sm text-slate-600">
                      {pack ? `${pack.name} pack - ${monthlyFeeText(r.monthly_amount)}` : r.pack_tier}
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${s.cls}`}>{s.label}</span>
                </div>
                {running && !sold && r.current_period_end && (
                  <p className="text-sm text-slate-700">Next payment: {nzDate(r.current_period_end)}</p>
                )}
                {running && sold && (
                  <p className="text-sm text-slate-700">Congratulations on your sale. Your monthly fee stops before the next payment.</p>
                )}
                {r.status === "canceled" && r.cancel_reason === "sold" && (
                  <p className="text-sm text-slate-700">Stopped automatically because your home sold.</p>
                )}
                  {r.status === "canceled" && r.cancel_reason === "withdrawn" && (
                    <p className="text-sm text-slate-700">Stopped because you withdrew this listing. You will not be charged again.</p>
                  )}
                {r.pay_url && ["past_due", "unpaid"].includes(r.status) && (
                  <div className="flex flex-wrap items-center gap-3">
                    <a href={r.pay_url} className={pillPrimary}>Pay now</a>
                    <span className="text-sm text-slate-600">
                      {r.status === "unpaid" ? "Your listing is hidden until this is paid." : "Your listing stays up while we retry."}
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-sm">
        <Link href="/account/listings" className="font-semibold text-sunday-purple underline">Back to my listings</Link>
      </p>
    </main>
  );
}