import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import AccountNav from "@/components/account/AccountNav";

// The account menu with a small count beside "Recommended actions". Server component.
// The count is one quick database call: offers waiting for your answer, plus buyer messages and
// emails that have had no reply. The Recommended actions page has the full list, so it can show more.
// If the count cannot be read, the menu simply shows no number. It never breaks the page.
export default async function AccountNavWithCount() {
  let count = 0;
  try {
    const jar = await cookies();
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: { getAll: () => jar.getAll(), setAll: () => {} },
    });
    const { data, error } = await supabase.rpc("vh_actions_badge_count");
    if (!error && typeof data === "number" && Number.isFinite(data) && data > 0) count = Math.min(Math.floor(data), 99);
  } catch {
    count = 0;
  }
  return <AccountNav actionsCount={count} />;
}
