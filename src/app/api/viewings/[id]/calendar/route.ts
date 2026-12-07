// src/app/api/viewings/[id]/calendar/route.ts
//
// GET /api/viewings/<booking id>/calendar
// Returns a calendar invite (.ics) for one viewing booking.
//
// Who can download: only the buyer who booked or the listing's seller
// (and admins). This is enforced by the database's own security rules on
// the viewings table, because the query runs as the signed-in user.
// Anyone else gets "Not found", so the route never reveals whether a
// booking exists.

import { NextResponse, type NextRequest } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { buildIcs, icsFileName, icsHeaders } from "@/lib/calendar/ics";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type ViewingRow = {
  id: string;
  listing_id: string;
  status: string | null;
  slot_starts_at: string | null;
  slot_ends_at: string | null;
  cancelled_at: string | null;
};

type ListingRow = {
  headline: string | null;
  formatted_address: string | null;
};

function notFound() {
  return NextResponse.json({ error: "Not found" }, { status: 404, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID.test(id)) return notFound();

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(list) {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Called during a read-only render; safe to ignore.
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in" }, { status: 401, headers: { "Cache-Control": "private, no-store" } });
  }

  // Runs as the signed-in user: the security rules only return the row
  // to the buyer, the listing's seller, or an admin.
  const { data: viewingData, error: viewingError } = await supabase
    .from("viewings")
    .select("id, listing_id, status, slot_starts_at, slot_ends_at, cancelled_at")
    .eq("id", id)
    .maybeSingle();
  const viewing = viewingData as ViewingRow | null;
  if (viewingError || !viewing || !viewing.slot_starts_at || !viewing.slot_ends_at) return notFound();

  const { data: listingData } = await supabase
    .from("listings")
    .select("headline, formatted_address")
    .eq("id", viewing.listing_id)
    .maybeSingle();
  const listing = listingData as ListingRow | null;

  const label = listing?.headline || listing?.formatted_address || "Property viewing";
  const cancelled = viewing.cancelled_at !== null || (viewing.status ?? "").toLowerCase().includes("cancel");

  let ics: string;
  try {
    ics = buildIcs({
      id: viewing.id,
      startsAt: viewing.slot_starts_at,
      endsAt: viewing.slot_ends_at,
      title: `Viewing: ${label}`,
      location: listing?.formatted_address ?? null,
      description: "Booked through VendorHub.",
      cancelled,
      sequence: cancelled ? 1 : 0,
    });
  } catch {
    return notFound();
  }

  return new NextResponse(ics, {
    status: 200,
    headers: icsHeaders(icsFileName(listing?.formatted_address || label, viewing.slot_starts_at)),
  });
}