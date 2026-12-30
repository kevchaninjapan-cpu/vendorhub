// src/components/sales/SalePanel.tsx
//
// Shown on My listings for live and under offer listings. Finds the accepted
// offer (if any) and shows the right sale buttons.

import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import SaleButtons, { type AcceptedOffer } from "./SaleButtons";

export default async function SalePanel({ listingId }: { listingId: string }) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } },
  );

  const { data } = await supabase
    .from("offers")
    .select("*")
    .eq("listing_id", listingId)
    .eq("status", "accepted")
    .is("fell_through_at", null)
    .is("unconditional_at", null)
    .limit(1);

  const row = ((data ?? []) as Record<string, unknown>[])[0];
  const offer: AcceptedOffer | null = row
    ? {
        id: String(row.id),
        amount: Number(row.amount),
        conditions: Array.isArray(row.conditions) ? (row.conditions as unknown[]).map(String) : [],
      }
    : null;

  return <SaleButtons listingId={listingId} offer={offer} />;
}