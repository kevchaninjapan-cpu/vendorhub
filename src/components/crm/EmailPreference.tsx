import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import EmailPreferenceToggle from "./EmailPreferenceToggle";

// Buyer's "Don't email me about this listing" setting, on their message thread.
export default async function EmailPreference({ listingId }: { listingId: string }) {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  );
  const { data, error } = await supabase.rpc("crm_my_optout", { p_listing_id: listingId });
  if (error) return null;
  return <EmailPreferenceToggle listingId={listingId} initialOptedOut={data === true} />;
}