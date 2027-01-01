import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { BADGE_DISCLAIMER } from "@/lib/documents/readiness";
import { badgeReadiness } from "@/lib/documents/badge-rule";
import { OWNERSHIP_TYPES, type Ownership, type PackDoc } from "@/lib/documents/register";

type ListingRow = {
  member_id: string;
  ownership_type: string | null;
  property_type: string | null;
  disclosures: Record<string, unknown> | null;
  ready_to_buy: boolean | null;
  display_address_masked: boolean | null;
};

// Shows the seller whether the Ready to buy badge is earned, and what is still missing.
// The badge itself is decided in the database. This panel only explains it.
export default async function BadgeStatus({ listingId }: { listingId: string }) {
  const jar = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => jar.getAll(), setAll: () => {} },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: listing, error } = await supabase
    .from("listings")
    .select("member_id, ownership_type, property_type, disclosures, ready_to_buy, display_address_masked")
    .eq("id", listingId)
    .eq("member_id", user.id)
    .maybeSingle<ListingRow>();
  if (error || !listing) return null;

  const [{ data: docData }, { data: verification }] = await Promise.all([
    supabase
      .from("listing_documents")
      .select("id, doc_type, doc_kind, visibility, privacy_status, issued_on, reveals_address, requires_seller_approval")
      .eq("listing_id", listingId),
    supabase
      .from("verifications")
      .select("status")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<{ status: string }>(),
  ]);

  const ownership: Ownership = (OWNERSHIP_TYPES as readonly string[]).includes(listing.ownership_type ?? "")
    ? (listing.ownership_type as Ownership)
    : "unknown";

  const r = badgeReadiness({
    docs: (docData ?? []) as PackDoc[],
    ownership,
    propertyType: listing.property_type,
    weathertightnessDisclosed: listing.disclosures?.weathertightness_disclosed === true,
    sellerVerified: verification?.status === "approved",
    addressMasked: listing.display_address_masked !== false,
  });

  const awarded = listing.ready_to_buy === true;

  return (
    <section
      aria-labelledby="badge-heading"
      className={"space-y-3 rounded-2xl p-5 shadow-sm " + (r.eligible ? "bg-emerald-50 ring-1 ring-inset ring-emerald-200" : "bg-surface")}
    >
      <h2 id="badge-heading" className="text-xl font-bold">
        Ready to buy badge: {r.eligible ? "requirements met" : `${r.blockers.length} thing${r.blockers.length === 1 ? "" : "s"} left`}
      </h2>
      {r.eligible ? (
        <p className="text-sm text-emerald-900">
          {awarded
            ? "Your listing shows the Ready to buy badge to buyers."
            : "You meet every requirement. The badge is applied automatically and can take a little while to appear."}
        </p>
      ) : (
        <ul className="space-y-2">
          {r.blockers.map((b) => (
            <li key={b.id} className="rounded-xl bg-white p-3 text-sm ring-1 ring-inset ring-slate-200">
              <p className="font-bold">{b.label}</p>
              <p className="text-xs text-slate-600">{b.action}</p>
            </li>
          ))}
        </ul>
      )}
      {!r.eligible && awarded ? (
        <p className="text-xs text-amber-900">Your listing still shows the badge for now. It will be removed at the next check unless you fix the items above.</p>
      ) : null}
      {r.buildingReportExempt ? <p className="text-xs text-slate-600">A building report is not needed for a bare section.</p> : null}
      {r.approvalNotes.length > 0 ? (
        <p className="text-xs text-slate-600">
          Buyers will need to ask you first for: {r.approvalNotes.join(", ")}. You chose this, so it does not stop the badge. The listing page tells buyers that some documents may need your approval.
        </p>
      ) : null}
      <p className="text-xs text-slate-600">{BADGE_DISCLAIMER}</p>
    </section>
  );
}
