import { getAttribution } from "@/lib/crm/attribution-server";
import { PERIODS, buildPeople, filterPeople, parseListing, parsePeriod, summarise, toCsv } from "@/lib/crm/attribution";

export const dynamic = "force-dynamic";

// The channel table as a spreadsheet. Counts only: no names, emails or phone numbers.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const { raw, failed } = await getAttribution();
  if (failed) return new Response("Your marketing figures could not be loaded.", { status: 503, headers: { "Cache-Control": "no-store" } });

  const period = parsePeriod(url.searchParams.get("period"));
  const listingId = parseListing(url.searchParams.get("listing"), raw.listings);
  const days = PERIODS.find((p) => p.key === period)?.days ?? null;
  const summary = summarise(filterPeople(buildPeople(raw), { days, listingId }));

  return new Response(toCsv(summary), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="marketing-performance.csv"',
      "Cache-Control": "no-store",
    },
  });
}
