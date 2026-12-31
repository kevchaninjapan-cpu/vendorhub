import Link from "next/link";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import NegotiationsBoard, { type Negotiation } from "@/components/offers/NegotiationsBoard";
import PageHeader from "@/components/account/PageHeader";
import { notice, textLink } from "@/components/account/styles";

export const metadata: Metadata = { title: "Offers | VendorHub", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin?next=/account/offers");

  const { data, error } = await supabase.rpc("my_negotiations");
  if (error) {
    return <div className={notice.error}>Couldn&apos;t load your offers right now. Please try again shortly.</div>;
  }

  const all = (data ?? []) as Negotiation[];
  const selling = all.filter((n) => n.role === "seller");
  const buying = all.filter((n) => n.role === "buyer");
  const waiting = all.filter((n) => n.my_turn).length;

  // Buyers who haven't listed anything only see their own offers
  const buyerOnly = selling.length === 0 && buying.length > 0;

  return (
    <div className="space-y-10">
      <PageHeader
        eyebrow="Negotiations"
        title="Offers"
        description={
          waiting > 0 ? (
            <span className="inline-flex items-center gap-2">
              <span className="rounded-full bg-sunday-peach px-2.5 py-0.5 text-xs font-bold text-sunday-ink">
                {waiting} waiting
              </span>
              {waiting === 1 ? "An offer is" : "Offers are"} waiting for your response.
            </span>
          ) : (
            "Every offer, counter-offer and response, in order."
          )
        }
      />

      {!buyerOnly && selling.length > 0 ? (
        <section>
          <h2 className="mb-4 text-xl">Offers on my listings</h2>
          <NegotiationsBoard items={selling} emptyText="No offers on your listings yet." />
        </section>
      ) : null}

      <section>
        <h2 className="mb-4 text-xl">My offers</h2>
        <NegotiationsBoard
          items={buying}
          emptyText={
            <>
              You haven&apos;t made any offers yet. Not sure how it works?{" "}
              <Link href="/buying/making-an-offer" className={textLink}>
                Read the guide to making an offer
              </Link>
              .
            </>
          }
        />
      </section>

      {selling.length === 0 && buying.length === 0 ? (
        <section>
          <h2 className="mb-4 text-xl">Offers on my listings</h2>
          <NegotiationsBoard items={[]} emptyText="No offers on your listings yet." />
        </section>
      ) : null}
    </div>
  );
}
