"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { setLostReason } from "@/lib/crm/pipeline-actions";
import { LOST_REASONS } from "@/lib/crm/pipeline";

// Asks why a buyer did not go ahead. Optional, private to the seller, and it feeds the analytics pack later.
export default function LostReasonPicker({ listingId, kind, contactId, current }: { listingId: string; kind: "native" | "external" | "manual"; contactId: string; current: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [value, setValue] = useState(current);

  function choose(next: string) {
    setValue(next);
    if (!next) return;
    start(async () => {
      const res = await setLostReason(listingId, kind, contactId, next);
      if (!res.ok) {
        toast.error(res.error);
        setValue(current);
        return;
      }
      toast.success("Reason saved");
      router.refresh();
    });
  }

  return (
    <div>
      <label className="text-xs font-bold uppercase tracking-widest text-slate-500" htmlFor={`lost-${contactId}`}>
        Why did they not go ahead? (only you see this)
      </label>
      <select
        id={`lost-${contactId}`}
        value={value}
        disabled={pending}
        onChange={(e) => choose(e.target.value)}
        className="mt-2 block w-full max-w-sm rounded-full border border-slate-200 bg-surface px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm"
      >
        <option value="">Choose a reason (optional)</option>
        {LOST_REASONS.map((r) => (
          <option key={r.key} value={r.key}>
            {r.label}
          </option>
        ))}
      </select>
    </div>
  );
}
