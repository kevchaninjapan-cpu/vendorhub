import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { listDocumentsForOwner, getDownloadCounts } from "@/lib/documents/actions";
import DocumentsManager, { type OwnerDocumentRow } from "@/components/listings/documents/DocumentsManager";
import PageHeader from "@/components/account/PageHeader";
import ListingTabs from "@/components/account/ListingTabs";
import { notice } from "@/components/account/styles";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ListingDocumentsPage({ params }: Props) {
  const { id } = await params;

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/signin?redirect=${encodeURIComponent(`/account/listings/${id}/documents`)}`);
  }

  const { data: listing } = await supabase
    .from("listings")
    .select("id, member_id, headline, formatted_address, status")
    .eq("id", id)
    .maybeSingle<{
      id: string;
      member_id: string;
      headline: string | null;
      formatted_address: string | null;
      status: string;
    }>();

  if (!listing || listing.member_id !== user.id) notFound();

  const docs = await listDocumentsForOwner(id);

  // Counts are a nice-to-have; never let them break the page.
  let counts: Record<string, number> = {};
  try {
    counts = await getDownloadCounts(id);
  } catch {
    counts = {};
  }

  // Map field by field so file_path is never sent to the browser.
  const rows: OwnerDocumentRow[] = docs.map((d) => ({
    id: d.id,
    listing_id: d.listing_id,
    doc_type: d.doc_type,
    visibility: d.visibility,
    file_name: d.file_name,
    file_size: d.file_size,
    mime_type: d.mime_type,
    label: d.label,
    created_at: d.created_at,
    updated_at: d.updated_at,
    downloads: counts[d.id] ?? 0,
  }));

  const title = listing.headline ?? listing.formatted_address ?? "Your listing";
  const isVisible = listing.status === "live" || listing.status === "under_offer";

  return (
    <div className="max-w-4xl">
      <PageHeader
        back={{ href: "/account/listings", label: "My listings" }}
        eyebrow={title}
        title="Documents"
        description="Upload your documents here. Each one needs a privacy review on the Information pack tab before buyers can see it."
      />
      <ListingTabs listingId={listing.id} />

      {!isVisible ? (
        <p className={notice.warning + " mb-6"}>Buyers will see these documents once your listing is live.</p>
      ) : null}

      <DocumentsManager listingId={listing.id} documents={rows} />
    </div>
  );
}
