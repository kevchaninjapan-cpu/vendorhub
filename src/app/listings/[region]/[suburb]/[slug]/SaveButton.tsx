"use client";

import { useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";

export default function SaveButton({ listingId }: { listingId: string }) {
  const supabase = createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );

  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase
        .from("saved_listings")
        .select("id")
        .eq("user_id", user.id)
        .eq("listing_id", listingId)
        .maybeSingle();
      if (active) setSaved(!!data);
    })();
    return () => {
      active = false;
    };
  }, [listingId, supabase]);

  async function toggle() {
    setBusy(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        window.location.href = `/signin?next=${encodeURIComponent(window.location.pathname)}`;
        return;
      }
      if (saved) {
        await supabase
          .from("saved_listings")
          .delete()
          .eq("user_id", user.id)
          .eq("listing_id", listingId);
        setSaved(false);
      } else {
        await supabase
          .from("saved_listings")
          .insert({ user_id: user.id, listing_id: listingId });
        setSaved(true);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      aria-pressed={saved}
      className={
        "flex h-12 w-full items-center justify-center gap-2 rounded-full border px-5 text-sm font-bold shadow-sm transition disabled:cursor-not-allowed disabled:opacity-60 " +
        (saved
          ? "border-sunday-purple bg-blue-50 text-sunday-purple"
          : "border-slate-200 bg-surface text-slate-900 hover:border-sunday-purple hover:text-sunday-purple")
      }
    >
      <span aria-hidden="true" className="text-lg leading-none">
        {saved ? "♥" : "♡"}
      </span>
      <span>{saved ? "Saved" : "Save this listing"}</span>
    </button>
  );
}
