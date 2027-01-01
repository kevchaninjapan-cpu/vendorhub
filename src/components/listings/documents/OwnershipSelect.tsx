"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setOwnershipType } from "@/lib/documents/pack-actions";
import { OWNERSHIP_LABELS, OWNERSHIP_TYPES, type Ownership } from "@/lib/documents/register";

export default function OwnershipSelect({ listingId, value }: { listingId: string; value: Ownership }) {
  const router = useRouter();
  const [current, setCurrent] = useState<Ownership>(value);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function change(next: Ownership) {
    setBusy(true);
    setError(null);
    const res = await setOwnershipType(listingId, next);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setCurrent(next);
    router.refresh();
  }

  return (
    <div>
      <label className="block text-sm font-semibold">
        How is the property owned?
        <select value={current} disabled={busy} onChange={(e) => change(e.target.value as Ownership)} className="mt-1 w-full max-w-xs rounded-lg border border-slate-300 bg-white p-2 text-sm">
          {OWNERSHIP_TYPES.map((o) => (
            <option key={o} value={o}>{OWNERSHIP_LABELS[o]}</option>
          ))}
        </select>
      </label>
      <p className="mt-1 text-xs text-slate-600">This decides which extra documents we suggest. Your lawyer can confirm it.</p>
      {error ? <p role="alert" className="text-xs font-semibold text-red-700">{error}</p> : null}
    </div>
  );
}
