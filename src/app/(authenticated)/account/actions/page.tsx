import PageHeader from "@/components/account/PageHeader";
import RecommendedActions from "@/components/crm/RecommendedActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Recommended actions - VendorHub" };

export default async function ActionsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = await searchParams;
  const category = typeof p.category === "string" ? p.category : "";
  return (
    <div className="max-w-4xl">
      <PageHeader eyebrow="Your sale" title="Recommended actions" description="What to do next, based on what has happened on your listings." />
      <RecommendedActions category={category} />
    </div>
  );
}
