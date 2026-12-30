import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Metadata } from "next";
import PageHeader from "@/components/account/PageHeader";
import { notice, pillPrimary } from "@/components/account/styles";
import AlertRow from "@/components/alerts/AlertRow";
import { filtersToBuyHref, sanitizeFilters } from "@/lib/alerts/filters";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Alerts \u2014 VendorHub", robots: { index: false, follow: false } };

type Row = { id: string; name: string; filters: unknown; alert_frequency: string; created_at: string };

export default async function AlertsPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin?redirect=%2Faccount%2Falerts");

  const { data, error } = await supabase
    .from("saved_searches")
    .select("id, name, filters, alert_frequency, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  const rows = (data ?? []) as Row[];

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="Buying"
        title="Alerts"
        description="We email you when a new home matches a search you've saved."
        actions={
          <Link href="/buy" className={pillPrimary}>
            Browse homes
          </Link>
        }
      />

      {error ? <p className={notice.error + " mb-6"}>We couldn&apos;t load your alerts. Please try again shortly.</p> : null}

      <p className={notice.info + " mb-6"}>
        We email at most once a day, and only when something new matches. Street addresses that owners have hidden are
        never shown. Emails go to the address you signed up with.
      </p>

      {rows.length === 0 && !error ? (
        <div className="rounded-[28px] bg-sunday-peach-soft p-10 text-center">
          <h2 className="text-xl">No alerts yet</h2>
          <p className="mt-2 text-slate-600">
            Search for homes on VendorHub, then choose <strong>Get alerts for this search</strong>.
          </p>
          <Link href="/buy" className={pillPrimary + " mt-6"}>
            Browse homes
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {rows.map((r) => (
            <AlertRow
              key={r.id}
              id={r.id}
              name={r.name}
              active={r.alert_frequency === "daily"}
              createdLabel={new Date(r.created_at).toLocaleDateString("en-NZ", {
                timeZone: "Pacific/Auckland",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
              href={filtersToBuyHref(sanitizeFilters(r.filters))}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
