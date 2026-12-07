"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { removeSavedListing } from "@/lib/saved/actions";
import { pillSm } from "@/components/account/styles";

export default function RemoveSavedButton({ listingId }: { listingId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setBusy(true);
    setError(null);
    const res = await removeSavedListing(listingId);
    setBusy(false);
    if (!res.ok) {
      setError(res.error ?? "Couldn't remove that home.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex shrink-0 flex-col items-end">
      <button type="button" onClick={handleClick} disabled={busy} className={pillSm.outline}>
        {busy ? "Removing\u2026" : "♥ Remove"}
      </button>
      {error ? <p className="mt-1 text-xs font-semibold text-red-600">{error}</p> : null}
    </div>
  );
}
