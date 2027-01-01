import { notFound, redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { listSessionsForOwner } from "@/lib/viewings/actions";
import { listRequestsForOwner } from "@/lib/viewings/requests";
import ViewingsManager from "@/components/listings/viewings/ViewingsManager";
import RequestsManager from "@/components/listings/viewings/RequestsManager";
import PastViewingsSection from "@/components/crm/PastViewingsSection";
import PageHeader from "@/components/account/PageHeader";
import ListingTabs from "@/components/account/ListingTabs";
import { notice } from "@/components/account/styles";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

export default async function ListingViewingsPage({ params }: Props) {
  const { id } = await params;

  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/signin?redirect=${encodeURIComponent(`/account/listings/${id}/viewings`)}`);
  }

  const { data: listing } = await supabase
    .from("listings")
    .select("id, member_id, headline, formatted_address, status, accepts_viewing_requests")
    .eq("id", id)
    .maybeSingle<{
      id: string;
      member_id: string;
      headline: string | null;
      formatted_address: string | null;
      status: string;
      accepts_viewing_requests: boolean | null;
    }>();

  if (!listing || listing.member_id !== user.id) notFound();

  const [sessions, requests] = await Promise.all([listSessionsForOwner(id), listRequestsForOwner(id)]);

  const title = listing.headline ?? listing.formatted_address ?? "Your listing";
  const isVisible = listing.status === "live" || listing.status === "under_offer";

  return (
    <div className="max-w-4xl">
      <PageHeader
        back={{ href: "/account/listings", label: "My listings" }}
        eyebrow={title}
        title="Open homes and viewings"
        description="Set open home times and reply to private viewing requests."
      />
      <ListingTabs listingId={listing.id} />

      {!isVisible ? (
        <p className={notice.warning + " mb-6"}>Buyers can book and send requests once your listing is live.</p>
      ) : null}

      <div className="space-y-8">
        <RequestsManager
          listingId={listing.id}
          sellerId={user.id}
          accepts={listing.accepts_viewing_requests !== false}
          requests={requests}
        />
        <ViewingsManager listingId={listing.id} sessions={sessions} />
          <PastViewingsSection listingId={listing.id} />
      </div>
    </div>
  );
}
