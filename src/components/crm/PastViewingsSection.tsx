import { contactDb } from "@/lib/crm/buyer-contacts-server";
import AttendanceList, { type PastViewingRow } from "./AttendanceList";

type ViewingRow = { id: string; buyer_name: string | null; slot_starts_at: string | null; open_home_id: string | null; attended: boolean | null };
type HomeRow = { id: string; kind: string; starts_at: string };

// Booked viewings that have started, so the seller can record who attended. Server component.
// The page around it has already checked the listing belongs to the signed-in seller.
export default async function PastViewingsSection({ listingId }: { listingId: string }) {
  const { db } = await contactDb();
  const { data, error } = await db
    .from("viewings")
    .select("id, buyer_name, slot_starts_at, open_home_id, attended")
    .eq("listing_id", listingId)
    .eq("status", "booked")
    .limit(300);

  let rows: PastViewingRow[] = [];
  if (!error) {
    const viewings = (data ?? []) as ViewingRow[];
    const homeIds = Array.from(new Set(viewings.map((v) => v.open_home_id).filter((x): x is string => !!x)));
    const homes = new Map<string, HomeRow>();
    if (homeIds.length > 0) {
      const { data: homeData } = await db.from("listing_open_homes").select("id, kind, starts_at").in("id", homeIds);
      for (const h of (homeData ?? []) as HomeRow[]) homes.set(h.id, h);
    }
    const now = Date.now();
    rows = viewings
      .map((v): PastViewingRow | null => {
        const home = v.open_home_id ? homes.get(v.open_home_id) : undefined;
        const startsAt = v.slot_starts_at ?? home?.starts_at ?? null;
        if (!startsAt || Date.parse(startsAt) > now) return null;
        return { id: v.id, buyerName: v.buyer_name?.trim() || "Buyer", startsAt, kind: home?.kind === "private" ? "private" : "open_home", attended: v.attended };
      })
      .filter((r): r is PastViewingRow => r !== null)
      .sort((a, b) => Date.parse(b.startsAt) - Date.parse(a.startsAt))
      .slice(0, 50);
  }

  return (
    <section aria-labelledby="attendance-heading" className="space-y-3 rounded-2xl bg-surface p-6 shadow-md sm:p-8">
      <h2 id="attendance-heading" className="text-xl font-bold">
        Who came to your viewings
      </h2>
      <p className="text-sm text-slate-600">Record whether each booked buyer attended. This is your own record. It appears on their activity timeline and is not shown to the buyer.</p>
      {error ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">
          Past viewings could not be loaded.
        </p>
      ) : null}
      <AttendanceList listingId={listingId} rows={rows} />
    </section>
  );
}
