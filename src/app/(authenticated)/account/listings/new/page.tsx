import { ListingWizard } from "@/components/listings/wizard/ListingWizard";
import PageHeader from "@/components/account/PageHeader";
import type { ListingDraft } from "@/types/marketplace";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Create listing \u2014 VendorHub" };

const PACKS = ["starter", "pro", "elite"] as const;

export default async function NewListingPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; pack?: string }>;
}) {
  // Accepts ?plan= and ?pack= (the pricing page uses ?pack=)
  const { plan, pack: packParam } = await searchParams;
  const pack = PACKS.find((p) => p === (plan ?? packParam));
  const initial = pack ? ({ pack_tier: pack } as ListingDraft) : undefined;

  return (
    <div className="max-w-3xl">
      <PageHeader
        back={{ href: "/account/listings", label: "My listings" }}
        eyebrow="New listing"
        title="Create a new listing"
        description="Five quick steps. We'll save your progress automatically as a draft."
      />
      <ListingWizard initial={initial} />
    </div>
  );
}
