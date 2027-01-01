"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setRecommendationState } from "@/lib/crm/recommendation-actions";

const btn = "rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:border-sunday-purple disabled:opacity-60";

export default function RecommendationControls({ listingId, recKey, fingerprint, hidden }: { listingId: string; recKey: string; fingerprint: string; hidden: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [days, setDays] = useState("1");

  function go(action: string, d: number | null) {
    setError(null);
    start(async () => {
      const res = await setRecommendationState(listingId, recKey, fingerprint, action, d);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {hidden ? (
        <button type="button" className={btn} disabled={pending} onClick={() => go("clear", null)}>
          Show again
        </button>
      ) : (
        <>
          <button type="button" className={btn} disabled={pending} onClick={() => go("completed", null)}>
            Mark as done
          </button>
          <span className="inline-flex items-center gap-1">
            <label className="sr-only" htmlFor={`snooze-${recKey}`}>
              Snooze for
            </label>
            <select id={`snooze-${recKey}`} value={days} onChange={(e) => setDays(e.target.value)} className="rounded-lg border border-slate-300 bg-white p-1 text-xs">
              <option value="1">1 day</option>
              <option value="3">3 days</option>
              <option value="7">7 days</option>
            </select>
            <button type="button" className={btn} disabled={pending} onClick={() => go("snoozed", Number(days))}>
              Snooze
            </button>
          </span>
          <button type="button" className={btn} disabled={pending} onClick={() => go("dismissed", null)}>
            Dismiss
          </button>
        </>
      )}
      {error ? (
        <p role="alert" className="w-full text-xs font-semibold text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
