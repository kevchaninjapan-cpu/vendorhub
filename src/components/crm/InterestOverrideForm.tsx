"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { setInterestOverride } from "@/lib/crm/interest-actions";
import { MAX_REASON } from "@/lib/crm/interest";

const input = "mt-1 w-full rounded-lg border border-slate-300 bg-white p-2 text-sm";

export default function InterestOverrideForm({
  listingId,
  contactId,
  currentLevel,
  hasOverride,
}: {
  listingId: string;
  contactId: string;
  currentLevel: string;
  hasOverride: boolean;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [level, setLevel] = useState(hasOverride ? currentLevel : "auto");
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  function save() {
    setNote(null);
    start(async () => {
      const res = await setInterestOverride(listingId, "native", contactId, level, reason, days === "" ? null : Number(days));
      if (!res.ok) return setNote({ ok: false, text: res.error });
      setNote({ ok: true, text: level === "auto" ? "Back to the automatic level." : "Override saved." });
      router.refresh();
    });
  }

  return (
    <div className="space-y-3 rounded-xl bg-white p-4 ring-1 ring-inset ring-slate-200">
      <h3 className="font-bold">Change this level</h3>
      <p className="text-xs text-slate-600">Use this when you know something VendorHub cannot see, for example from a phone call. The automatic score keeps working underneath.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="text-sm font-semibold">
          Level
          <select value={level} onChange={(e) => setLevel(e.target.value)} className={input}>
            <option value="auto">Automatic</option>
            <option value="hot">Hot</option>
            <option value="warm">Warm</option>
            <option value="cold">Cold</option>
            <option value="none">Unclassified</option>
          </select>
        </label>
        <label className="text-sm font-semibold">
          For how long
          <select value={days} onChange={(e) => setDays(e.target.value)} disabled={level === "auto"} className={input}>
            <option value="">Until I change it</option>
            <option value="7">7 days</option>
            <option value="14">14 days</option>
            <option value="30">30 days</option>
          </select>
        </label>
        <label className="text-sm font-semibold sm:col-span-3">
          Reason (optional)
          <input value={reason} maxLength={MAX_REASON} onChange={(e) => setReason(e.target.value)} disabled={level === "auto"} className={input} />
        </label>
      </div>
      <button type="button" onClick={save} disabled={pending} className="rounded-full bg-sunday-purple px-5 py-2 text-sm font-bold text-white disabled:opacity-60">
        {pending ? "Saving..." : "Save"}
      </button>
      {note ? (
        <p role={note.ok ? "status" : "alert"} className={note.ok ? "text-sm text-emerald-800" : "text-sm font-semibold text-red-700"}>
          {note.text}
        </p>
      ) : null}
    </div>
  );
}
