import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { gatedByAddress, type GatingDoc } from "@/lib/documents/gating";

// A warning on the Information pack page when buyers would have to be approved one by one for
// documents that show a hidden street address. The database already enforces the approval. This
// just tells the seller so they are not surprised when buyers are refused.
export default async function GatedDocsNotice({ listingId }: { listingId: string }) {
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
    .select("display_address_masked")
    .eq("id", listingId)
    .eq("member_id", user.id)
    .maybeSingle<{ display_address_masked: boolean | null }>();
  if (error || !listing) return null;

  const { data: docs, error: docError } = await supabase
    .from("listing_documents")
    .select("id, doc_type, doc_kind, visibility, privacy_status, reveals_address, requires_seller_approval")
    .eq("listing_id", listingId);
  if (docError) return null;

  const gated = gatedByAddress((docs ?? []) as GatingDoc[], listing.display_address_masked !== false);
  if (gated.length === 0) return null;

  return (
    <section aria-labelledby="gated-heading" className="space-y-2 rounded-2xl bg-amber-50 p-5 ring-1 ring-inset ring-amber-200">
      <h2 id="gated-heading" className="text-lg font-bold">
        Buyers need your approval for {gated.length} document{gated.length === 1 ? "" : "s"}
      </h2>
      <p className="text-sm text-slate-800">
        Your listing hides its street address, and these documents show it. Buyers have to message you and be approved one by one. For a document to be available straight
        away, upload a copy with the address removed from the file itself. If one of these is a required document for your Ready to buy badge, it also stops the badge until you do that, or choose to require your approval for it yourself.
      </p>
      <ul className="list-disc space-y-0.5 pl-5 text-sm text-slate-800">
        {gated.map((g) => (
          <li key={g.id}>{g.label}</li>
        ))}
      </ul>
    </section>
  );
}
