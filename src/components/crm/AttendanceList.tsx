"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { markViewingAttendance } from "@/lib/crm/activity-actions";
import { attendanceText, type AttendanceValue } from "@/lib/crm/activity";
import { formatNzDate, formatNzTime } from "@/lib/viewings/time";

export type PastViewingRow = { id: string; buyerName: string; startsAt: string; kind: "open_home" | "private"; attended: boolean | null };

const btn = "rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:border-sunday-purple disabled:opacity-60";
const on = "rounded-full bg-sunday-purple px-3 py-1 text-xs font-bold text-white disabled:opacity-60";

export default function AttendanceList({ listingId, rows }: { listingId: string; rows: PastViewingRow[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  function set(id: string, value: AttendanceValue) {
    setBusyId(id);
    setErrors((e) => ({ ...e, [id]: "" }));
    start(async () => {
      const res = await markViewingAttendance(listingId, id, value);
      if (!res.ok) setErrors((e) => ({ ...e, [id]: res.error }));
      else router.refresh();
      setBusyId(null);
    });
  }

  if (rows.length === 0) return <p className="text-sm text-slate-600">No viewings to record yet. They appear here once a booked viewing has started.</p>;

  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.id} className="space-y-2 rounded-xl bg-slate-50 p-3 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="break-all font-semibold">{r.buyerName}</p>
              <p className="text-xs text-slate-600">
                {r.kind === "private" ? "Private viewing" : "Open home"}, {formatNzDate(r.startsAt)}, {formatNzTime(r.startsAt)}
              </p>
            </div>
            <span className="text-xs font-semibold text-slate-700">{attendanceText(r.attended)}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={r.attended === true ? on : btn} disabled={pending && busyId === r.id} onClick={() => set(r.id, "yes")}>
              Attended
            </button>
            <button type="button" className={r.attended === false ? on : btn} disabled={pending && busyId === r.id} onClick={() => set(r.id, "no")}>
              Did not attend
            </button>
            {r.attended !== null ? (
              <button type="button" className={btn} disabled={pending && busyId === r.id} onClick={() => set(r.id, "clear")}>
                Clear
              </button>
            ) : null}
          </div>
          {errors[r.id] ? (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {errors[r.id]}
            </p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
