import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { type PipelineData } from "@/components/crm/PipelineView";
import PipelineWithExtras from "@/components/crm/PipelineWithExtras";
import PageHeader from "@/components/account/PageHeader";
import { notice } from "@/components/account/styles";

export const dynamic = "force-dynamic";
export const metadata = { title: "Buyer pipeline | VendorHub", robots: { index: false, follow: false } };

export default async function PipelinePage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin?next=/account/pipeline");

  const { data, error } = await supabase.rpc("seller_pipeline");

  return (
    <>
      <PageHeader
        eyebrow="Selling"
        title="Buyer pipeline"
        description="Every buyer who has enquired, booked a viewing or made an offer on your listings. Stages update automatically."
      />
      {error || !data ? (
        <p className={notice.error}>Couldn&apos;t load your pipeline right now. Please try again shortly.</p>
      ) : (
        <PipelineWithExtras data={data as PipelineData} />
      )}
    </>
  );
}
