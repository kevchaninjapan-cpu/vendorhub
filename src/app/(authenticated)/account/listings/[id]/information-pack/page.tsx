import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import PageHeader from "@/components/account/PageHeader";
import ListingTabs from "@/components/account/ListingTabs";
import PackUploader from "@/components/listings/documents/PackUploader";
import OwnershipSelect from "@/components/listings/documents/OwnershipSelect";
import BadgeStatus from "@/components/listings/documents/BadgeStatus";
import GatedDocsNotice from "@/components/listings/documents/GatedDocsNotice";
import DocumentControls, { type ControlDoc, type Person } from "@/components/listings/documents/DocumentControls";
import {
  OWNERSHIP_TYPES,
  STATUS_LABELS,
  effectiveKind,
  kindById,
  packProgress,
  type Ownership,
  type PackDoc,
} from "@/lib/documents/register";
import type { DocumentVisibility } from "@/lib/documents/schema";

export const dynamic = "force-dynamic";

type DocRow = {
  id: string;
  doc_type: string;
  doc_kind: string | null;
  visibility: DocumentVisibility;
  file_name: string;
  label: string | null;
  privacy_status: string | null;
  reveals_address: boolean | null;
  requires_seller_approval: boolean | null;
  issued_on: string | null;
};

const STATUS_STYLE: Record<string, string> = {
  ready: "bg-emerald-100 text-emerald-800",
  missing: "bg-slate-200 text-slate-800",
};

export default async function InformationPackPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const jar = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => jar.getAll(), setAll: () => {} },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/signin?redirect=${encodeURIComponent(`/account/listings/${id}/information-pack`)}`);

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id, member_id, headline, formatted_address, status, display_address_masked, ownership_type")
    .eq("id", id)
    .maybeSingle<{
      id: string;
      member_id: string;
      headline: string | null;
      formatted_address: string | null;
      status: string;
      display_address_masked: boolean | null;
      ownership_type: string | null;
    }>();

  if (listingError && /ownership_type/.test(listingError.message)) {
    return (
      <div className="max-w-3xl">
        <PageHeader back={{ href: "/account/listings", label: "My listings" }} eyebrow="Property information pack" title="Database update needed" />
        <p className="rounded-xl bg-amber-50 p-4 text-sm">Apply the CRM C2A database script, then reload this page.</p>
      </div>
    );
  }
  if (!listing || listing.member_id !== user.id) notFound();

  const ownership: Ownership = (OWNERSHIP_TYPES as readonly string[]).includes(listing.ownership_type ?? "")
    ? (listing.ownership_type as Ownership)
    : "unknown";
  const masked = listing.display_address_masked !== false;

  const { data: docData, error: docError } = await supabase
    .from("listing_documents")
    .select("id, doc_type, doc_kind, visibility, file_name, label, privacy_status, reveals_address, requires_seller_approval, issued_on")
    .eq("listing_id", id)
    .order("created_at", { ascending: false });
  const docs = (docData ?? []) as DocRow[];

  const [{ data: grantData }, { data: contactData }] = await Promise.all([
    docs.length
      ? supabase.from("listing_document_grants").select("document_id, buyer_id").in("document_id", docs.map((d) => d.id))
      : Promise.resolve({ data: [] as { document_id: string; buyer_id: string }[] }),
    supabase.rpc("vh_my_buyer_contacts"),
  ]);

  const leads: Person[] = ((contactData ?? []) as { kind: string; contact_id: string; listing_id: string; display_name: string }[])
    .filter((c) => c.kind === "native" && c.listing_id === id)
    .map((c) => ({ id: c.contact_id, name: c.display_name }));
  const nameOf = (buyerId: string) => leads.find((l) => l.id === buyerId)?.name ?? "Buyer";
  const grantsFor = (docId: string): Person[] =>
    ((grantData ?? []) as { document_id: string; buyer_id: string }[])
      .filter((g) => g.document_id === docId)
      .map((g) => ({ id: g.buyer_id, name: nameOf(g.buyer_id) }));

  const progress = packProgress(docs as PackDoc[], ownership);
  const title = listing.headline ?? listing.formatted_address ?? "Your listing";

  return (
    <div className="max-w-4xl space-y-8">
      <PageHeader
        back={{ href: "/account/listings", label: "My listings" }}
        eyebrow={title}
        title="Property information pack"
        description="Prepare the documents buyers expect, and check each one for privacy before it is shared."
      />
      <ListingTabs listingId={listing.id} />

      {docError ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-4 text-sm">
          Some document details could not be loaded. Apply the CRM C2A database script if you have not yet.
        </p>
      ) : null}

      <section className="space-y-3 rounded-2xl bg-surface p-5 shadow-sm">
        <OwnershipSelect listingId={listing.id} value={ownership} />
        {progress.ownershipUnknown ? (
          <p className="text-sm text-amber-900">Confirm how the property is owned so we can suggest the right documents.</p>
        ) : null}
      </section>

      <BadgeStatus listingId={listing.id} />

      <GatedDocsNotice listingId={listing.id} />

      <section className="space-y-3">
        <h2 className="text-xl font-bold">
          Your checklist: {progress.ready} of {progress.required} ready
        </h2>
        <p className="text-sm text-slate-600">
          A document is ready when it has had its privacy review, buyers can see it, and it is not out of date. These are VendorHub preparation
          standards, not legal requirements. The Ready to buy badge needs every item below, plus the checks in the panel above.
        </p>
        <ul className="space-y-2">
          {progress.items.map((i) => (
            <li key={i.kind.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 ring-1 ring-inset ring-slate-200">
              <div className="min-w-0">
                <p className="text-sm font-bold">{i.kind.label}</p>
                {i.action ? <p className="text-xs text-slate-600">{i.action}</p> : null}
              </div>
              <span className={"rounded-full px-3 py-1 text-xs font-bold " + (STATUS_STYLE[i.status] ?? "bg-amber-100 text-amber-900")}>
                {STATUS_LABELS[i.status]}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <PackUploader listingId={listing.id} />

      <section className="space-y-3">
        <h2 className="text-xl font-bold">Your documents</h2>
        {docs.length === 0 ? <p className="text-sm text-slate-600">Nothing uploaded yet.</p> : null}
        <ul className="space-y-3">
          {docs.map((d) => {
            const kind = kindById(effectiveKind(d));
            const control: ControlDoc = {
              id: d.id,
              kindLabel: kind?.label ?? "Document",
              fileName: d.file_name,
              label: d.label,
              visibility: d.visibility,
              reviewed: d.privacy_status === "seller_reviewed",
              revealsAddress: d.reveals_address,
              requireApproval: !!d.requires_seller_approval,
              issuedOn: d.issued_on,
            };
            return <DocumentControls key={d.id} listingId={listing.id} doc={control} addressMasked={masked} granted={grantsFor(d.id)} leads={leads} />;
          })}
        </ul>
      </section>
    </div>
  );
}
