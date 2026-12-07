"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  confirmViewingRequest,
  declineViewingRequest,
  setAcceptsViewingRequests,
} from "@/lib/viewings/requests";
import {
  REQUEST_LENGTH_OPTIONS,
  REQUEST_STATUS_LABELS,
  describeAvailability,
  formatDateOnly,
  isOpenRequest,
  isoWeekday,
  matchingDates,
  toMinutes,
  type OwnerRequest,
} from "@/lib/viewings/request-schema";
import { formatNzRange, nzToday } from "@/lib/viewings/time";
import MessageThread from "./MessageThread";
import { choice, field, inlineNotice, label, pillDanger, pillPrimary, textLink } from "@/components/account/styles";

type Notice = { kind: "ok" | "error"; text: string } | null;

export default function RequestsManager({
  listingId,
  sellerId,
  accepts,
  requests,
}: {
  listingId: string;
  sellerId: string;
  accepts: boolean;
  requests: OwnerRequest[];
}) {
  const router = useRouter();
  const [enabled, setEnabled] = useState(accepts);
  const [toggling, setToggling] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);

  const open = requests.filter((r) => isOpenRequest(r.status));
  const earlier = requests.filter((r) => !isOpenRequest(r.status)).slice(0, 10);

  async function toggle() {
    const next = !enabled;
    setToggling(true);
    setNotice(null);
    const res = await setAcceptsViewingRequests(listingId, next);
    setToggling(false);
    if (!res.ok) {
      setNotice({ kind: "error", text: res.error ?? "Couldn't change the setting." });
      return;
    }
    setEnabled(next);
    router.refresh();
  }

  return (
    <section className="rounded-2xl bg-surface p-6 shadow-md sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl">Viewing requests</h2>

        {/* On/off switch */}
        <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-slate-700">
          <span>Accept private viewing requests</span>
          <span className="relative inline-flex">
            <input
              type="checkbox"
              role="switch"
              checked={enabled}
              disabled={toggling}
              onChange={toggle}
              className="peer sr-only"
            />
            <span className="h-6 w-11 rounded-full bg-slate-300 transition peer-checked:bg-sunday-purple peer-focus-visible:ring-4 peer-focus-visible:ring-sunday-purple/30 peer-disabled:opacity-60" />
            <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
          </span>
        </label>
      </div>
      <p className="mt-2 text-sm text-slate-600">
        Buyers tell you the days and times they&apos;re free. Confirm a time inside their window and it&apos;s booked
        straight away; suggest one outside it and they&apos;ll need to accept.
      </p>

      {notice ? <p className={inlineNotice(notice.kind) + " mt-5"}>{notice.text}</p> : null}

      {open.length === 0 ? (
        <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No open requests.</p>
      ) : (
        <ul className="mt-5 space-y-4">
          {open.map((r) => (
            <RequestCard key={r.id} request={r} sellerId={sellerId} onNotice={setNotice} />
          ))}
        </ul>
      )}

      {earlier.length > 0 ? (
        <details className="group mt-6">
          <summary className="cursor-pointer list-none text-sm font-bold text-slate-700 hover:text-sunday-purple">
            <span className="inline-block transition group-open:rotate-90">›</span> Earlier requests ({earlier.length})
          </summary>
          <ul className="mt-3 space-y-3">
            {earlier.map((r) => (
              <li key={r.id} className="rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">{r.buyer_name}</span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-slate-600 ring-1 ring-inset ring-slate-200">
                    {REQUEST_STATUS_LABELS[r.status]}
                  </span>
                </div>
                {r.status === "confirmed" && r.proposed_starts_at && r.proposed_ends_at ? (
                  <p className="mt-1 text-xs text-slate-600">{formatNzRange(r.proposed_starts_at, r.proposed_ends_at)}</p>
                ) : (
                  <p className="mt-1 text-xs text-slate-500">{describeAvailability(r)}</p>
                )}
                {r.thread ? <MessageThread thread={r.thread} viewerId={sellerId} otherLabel={r.buyer_name} /> : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

function RequestCard({
  request: r,
  sellerId,
  onNotice,
}: {
  request: OwnerRequest;
  sellerId: string;
  onNotice: (n: Notice) => void;
}) {
  const router = useRouter();
  const today = nzToday();
  const dates = useMemo(() => matchingDates(r, today), [r, today]);

  const [date, setDate] = useState(dates[0] ?? "");
  const [time, setTime] = useState(r.time_from.slice(0, 5));
  const [minutes, setMinutes] = useState(30);
  const [busy, setBusy] = useState(false);

  const inside =
    date !== "" &&
    time !== "" &&
    date >= r.date_from &&
    date <= r.date_to &&
    r.days.includes(isoWeekday(date)) &&
    toMinutes(time) >= toMinutes(r.time_from) &&
    toMinutes(time) + minutes <= toMinutes(r.time_to);

  async function handleConfirm() {
    if (!date || !time) {
      onNotice({ kind: "error", text: "Choose a date and time first." });
      return;
    }
    setBusy(true);
    onNotice(null);
    const res = await confirmViewingRequest(r.id, date, time, minutes);
    setBusy(false);
    if (!res.ok) {
      onNotice({ kind: "error", text: res.error ?? "Couldn't save that time." });
      return;
    }
    onNotice({
      kind: "ok",
      text:
        res.data?.status === "confirmed"
          ? `Viewing confirmed with ${r.buyer_name}. It's now under Upcoming.`
          : `Suggested time sent to ${r.buyer_name}.`,
    });
    router.refresh();
  }

  async function handleDecline() {
    const reason = window.prompt(`Decline ${r.buyer_name}'s request? You can add a short message for them (optional).`, "");
    if (reason === null) return;
    setBusy(true);
    onNotice(null);
    const res = await declineViewingRequest(r.id, reason);
    setBusy(false);
    if (!res.ok) {
      onNotice({ kind: "error", text: res.error ?? "Couldn't decline the request." });
      return;
    }
    onNotice({ kind: "ok", text: "Request declined." });
    router.refresh();
  }

  return (
    <li className="rounded-2xl bg-slate-50 p-5 ring-1 ring-inset ring-slate-200/70">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-bold text-slate-900">{r.buyer_name}</p>
          <a href={`tel:${r.buyer_phone.replace(/\s+/g, "")}`} className={textLink + " text-sm"}>
            {r.buyer_phone}
          </a>
        </div>
        <span className="rounded-full bg-sunday-peach px-2.5 py-1 text-xs font-bold text-sunday-ink">
          {REQUEST_STATUS_LABELS[r.status]}
        </span>
      </div>

      <p className="mt-3 text-sm text-slate-700">
        <span className="font-bold">Available:</span> {describeAvailability(r)}
      </p>
      {r.note ? <p className="mt-1 text-sm italic text-slate-600">&ldquo;{r.note}&rdquo;</p> : null}

      {r.status === "proposed" && r.proposed_starts_at && r.proposed_ends_at ? (
        <p className="mt-3 rounded-xl bg-sunday-butter px-4 py-3 text-sm text-slate-800">
          You suggested {formatNzRange(r.proposed_starts_at, r.proposed_ends_at)}. Waiting for the buyer to accept. You
          can suggest a different time below.
        </p>
      ) : null}

      <div className="mt-4 rounded-xl bg-white p-4 shadow-sm">
        <p className="text-sm font-bold text-slate-900">Days that suit the buyer</p>
        {dates.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {dates.map((d) => (
              <button key={d} type="button" aria-pressed={d === date} onClick={() => setDate(d)} className={choice(d === date)}>
                {formatDateOnly(d)}
              </button>
            ))}
          </div>
        ) : (
          <p className="mt-1 text-sm text-slate-500">
            None of the buyer&apos;s days are left. Pick another date below to suggest one.
          </p>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className={label}>Date</span>
            <input type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className={label}>Start</span>
            <input type="time" step={300} value={time} onChange={(e) => setTime(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className={label}>Length</span>
            <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={field}>
              {REQUEST_LENGTH_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m} minutes
                </option>
              ))}
            </select>
          </label>
        </div>

        {date && time ? (
          <p
            className={
              "mt-3 rounded-xl px-3 py-2 text-xs font-bold " +
              (inside ? "bg-emerald-50 text-emerald-700" : "bg-sunday-butter text-slate-800")
            }
          >
            {inside
              ? "✓ Inside the buyer's availability, so it will be booked straight away."
              : "Outside the buyer's availability, so they'll need to accept it first."}
          </p>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={handleConfirm} disabled={busy || !date || !time} className={pillPrimary}>
            {busy ? "Saving…" : inside ? "Confirm viewing" : "Suggest this time"}
          </button>
          <button type="button" onClick={handleDecline} disabled={busy} className={pillDanger}>
            Decline
          </button>
        </div>
      </div>

      {r.thread ? <MessageThread thread={r.thread} viewerId={sellerId} otherLabel={r.buyer_name} /> : null}
    </li>
  );
}
