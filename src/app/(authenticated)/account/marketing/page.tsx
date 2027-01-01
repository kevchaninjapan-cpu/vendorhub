import PageHeader from "@/components/account/PageHeader";
import MarketingPerformance from "@/components/crm/MarketingPerformance";

export const dynamic = "force-dynamic";
export const metadata = { title: "Marketing performance - VendorHub" };

export default async function MarketingPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  return (
    <div className="max-w-5xl">
      <PageHeader eyebrow="Your sale" title="Marketing performance" description="Which channels your buyers first came through, and how far they got." />
      <MarketingPerformance period={p.period} listing={p.listing} />
    </div>
  );
}
