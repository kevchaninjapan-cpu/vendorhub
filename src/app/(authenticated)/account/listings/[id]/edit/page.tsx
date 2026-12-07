import { loadDraft } from "@/lib/listings/actions";
import { ListingWizard } from "@/components/listings/wizard/ListingWizard";
import PageHeader from "@/components/account/PageHeader";
import ListingTabs from "@/components/account/ListingTabs";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Edit listing — VendorHub" };
export const dynamic = "force-dynamic";

export default async function EditListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let initial;
  try {
    initial = await loadDraft(id);
  } catch {
    notFound();
  }

  return (
    <div className="max-w-3xl">
      <PageHeader
        back={{ href: "/account/listings", label: "My listings" }}
        eyebrow="Your listing"
        title="Edit listing"
        description="Save your changes at any time, or submit for review again when ready."
      />
      <ListingTabs listingId={id} />
      <ListingWizard initial={initial} mode="edit" />
    </div>
  );
}
