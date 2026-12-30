// src/app/(authenticated)/account/listings/[id]/location/page.tsx
// Address privacy and pin position for a submitted or live listing.

import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Metadata } from "next";
import PageHeader from "@/components/account/PageHeader";
import { notice } from "@/components/account/styles";
import { pointFromGeom } from "@/lib/listings/geom";
import LocationSettings from "@/components/listings/location/LocationSettings";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Location and privacy \u2014 VendorHub",
  robots: { index: false, follow: false },
};

const EDITABLE = ["pending_review", "live", "under_offer", "payment_hold"];
const UUID = /^[0-9a-f-]{36}$/i;

type Row = {
  id: string;
  member_id: string;
  status: string;
  headline: string | null;
  formatted_address: string | null;
  display_address_masked: boolean | null;
  geom: unknown;
};

export default async function ListingLocationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();

  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/signin?redirect=${encodeURIComponent(`/account/listings/${id}/location`)}`);

  const { data } = await supabase
    .from("listings")
    .select("id, member_id, status, headline, formatted_address, display_address_masked, geom")
    .eq("id", id)
    .maybeSingle();
  const row = data as Row | null;
  if (!row || row.member_id !== user.id) notFound();

  // Drafts change their location in the listing wizard
  if (row.status === "draft" || row.status === "rejected") redirect(`/account/listings/${id}/edit`);

  const pos = pointFromGeom(row.geom);

  return (
    <div className="max-w-3xl">
      <PageHeader
        back={{ href: "/account/listings", label: "My listings" }}
        eyebrow="Your listing"
        title="Location and privacy"
        description="Choose whether buyers see your street address, and check your pin is on your home."
      />
      {EDITABLE.includes(row.status) ? (
        <LocationSettings
          listingId={row.id}
          address={row.formatted_address}
          initialShowAddress={row.display_address_masked === false}
          lat={pos?.lat ?? null}
          lng={pos?.lng ?? null}
        />
      ) : (
        <p className={notice.info}>This listing is no longer on the market, so its location can&apos;t be changed.</p>
      )}
    </div>
  );
}
