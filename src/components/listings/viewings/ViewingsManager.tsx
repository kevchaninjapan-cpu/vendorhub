"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createSession, cancelSession, cancelViewing } from "@/lib/viewings/actions";
import {
  DEFAULT_SLOT_MINUTES,
  SLOT_MINUTE_OPTIONS,
  VIEWING_KIND_LABELS,
  type OwnerSession,
  type ViewingKind,
} from "@/lib/viewings/schema";
import { formatNzDate, formatNzTime, nzToday } from "@/lib/viewings/time";
import { checkCard, field, inlineNotice, label, pillPrimary, pillSm, textLink } from "@/components/account/styles";

type Notice = { kind: "ok" | "error"; text: string } | null;

export default function ViewingsManager({
  listingId,
  sessions,
}: {
  listingId: string;
  sessions: OwnerSession[];
}) {
  const router = useRouter();
  const [kind, setKind] = useState<ViewingKind>("open_home");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [slotMinutes, setSlotMinutes] = useState<number>(DEFAULT_SLOT_MINUTES);
  const [maxAttendees, setMaxAttendees] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setNotice(null);
    setSaving(true);
    const max = maxAttendees.trim() ? Number(maxAttendees) : null;
    const res = await createSession({
      listing_id: listingId,
      kind,
      date,
      start_time: startTime,
      end_time: endTime,
      slot_minutes: slotMinutes,
      max_attendees: kind === "open_home" && max && Number.isFinite(max) ? max : null,
      notes: notes.trim() || undefined,
    });
    setSaving(false);
    if (!res.ok) {
      setNotice({ kind: "error", text: res.error ?? "Couldn't save that session." });
      return;
    }
    setNotice({ kind: "ok", text: `${VIEWING_KIND_LABELS[kind]} added.` });
    setDate("");
    setStartTime("");
    setEndTime("");
    setMaxAttendees("");
    setNotes("");
    router.refresh();
  }

  async function handleCancelSession(s: OwnerSession) {
    const n = s.bookings.length;
    const msg =
      n === 0
        ? "Cancel this session?"
        : `Cancel this session? ${n} ${n === 1 ? "buyer is" : "buyers are"} booked and will be emailed.`;
    if (!window.confirm(msg)) return;
    setBusy(s.id);
    setNotice(null);
    const res = await cancelSession(s.id);
    setBusy(null);
    if (!res.ok) {
      setNotice({ kind: "error", text: res.error ?? "Couldn't cancel that session." });
      return;
    }
    setNotice({ kind: "ok", text: "Session cancelled." });
    router.refresh();
  }

  async function handleCancelBooking(id: string, name: string | null) {
    if (!window.confirm(`Cancel ${name ?? "this buyer"}'s booking? They will be emailed.`)) return;
    setBusy(id);
    setNotice(null);
    const res = await cancelViewing(id);
    setBusy(null);
    if (!res.ok) {
      setNotice({ kind: "error", text: res.error ?? "Couldn't cancel that booking." });
      return;
    }
    setNotice({ kind: "ok", text: "Booking cancelled." });
    router.refresh();
  }

  return (
    <div className="space-y-8">
      <form onSubmit={handleCreate} className="rounded-2xl bg-surface p-6 shadow-md sm:p-8">
        <h2 className="text-xl">Add a time</h2>

        {/* Open home or private viewing. Each card highlights itself when chosen. */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {(["open_home", "private"] as ViewingKind[]).map((k) => (
            <label key={k} className={checkCard}>
              <input
                type="radio"
                name="kind"
                checked={kind === k}
                onChange={() => setKind(k)}
                className="mt-0.5 h-4 w-4 accent-sunday-purple"
              />
              <span>
                <span className="block font-bold text-slate-900">{VIEWING_KIND_LABELS[k]}</span>
                <span className="block text-xs text-slate-600">
                  {k === "open_home"
                    ? "Buyers tell you they're coming. Anyone can attend during the time."
                    : "The time is split into slots. Each buyer books one slot on their own."}
                </span>
              </span>
            </label>
          ))}
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-3">
          <label className="block">
            <span className={label}>Date</span>
            <input type="date" required min={nzToday()} value={date} onChange={(e) => setDate(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className={label}>Start</span>
            <input type="time" required step={300} value={startTime} onChange={(e) => setStartTime(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className={label}>Finish</span>
            <input type="time" required step={300} value={endTime} onChange={(e) => setEndTime(e.target.value)} className={field} />
          </label>

          {kind === "private" ? (
            <label className="block">
              <span className={label}>Slot length</span>
              <select value={slotMinutes} onChange={(e) => setSlotMinutes(Number(e.target.value))} className={field}>
                {SLOT_MINUTE_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {m} minutes
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <label className="block">
              <span className={label}>Limit (optional)</span>
              <input
                type="number"
                min={1}
                max={500}
                placeholder="No limit"
                value={maxAttendees}
                onChange={(e) => setMaxAttendees(e.target.value)}
                className={field}
              />
            </label>
          )}

          <label className="block sm:col-span-2">
            <span className={label}>Note for buyers (optional)</span>
            <input
              type="text"
              maxLength={300}
              placeholder="e.g. Park on the street, please"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className={field}
            />
          </label>
        </div>

        <p className="mt-3 text-xs text-slate-500">All times are New Zealand time.</p>

        {notice ? <p className={inlineNotice(notice.kind) + " mt-5"}>{notice.text}</p> : null}

        <div className="mt-6 border-t border-slate-200/70 pt-5">
          <button type="submit" disabled={saving} className={pillPrimary}>
            {saving ? "Saving…" : `Add ${VIEWING_KIND_LABELS[kind].toLowerCase()}`}
          </button>
        </div>
      </form>

      <section>
        <h2 className="text-xl">Upcoming</h2>
        {sessions.length === 0 ? (
          <p className="mt-3 rounded-2xl bg-slate-50 p-6 text-sm text-slate-500">Nothing scheduled yet.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {sessions.map((s) => (
              <li key={s.id} className="rounded-2xl bg-surface p-5 shadow-md">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className={
                        "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-lg " +
                        (s.kind === "private" ? "bg-sunday-peach-soft" : "bg-sunday-mint")
                      }
                    >
                      {s.kind === "private" ? "🗓️" : "🏡"}
                    </span>
                    <div>
                      <p className="font-bold text-slate-900">
                        {formatNzDate(s.starts_at)}, {formatNzTime(s.starts_at)} &ndash; {formatNzTime(s.ends_at)}
                      </p>
                      <p className="text-sm text-slate-600">
                        {s.kind === "private"
                          ? `Private viewings, ${s.slot_minutes}-minute slots`
                          : `Open home${s.max_attendees ? `, limit ${s.max_attendees}` : ""}`}
                        {" \u00b7 "}
                        <span className="font-semibold text-sunday-purple">
                          {s.bookings.length} {s.bookings.length === 1 ? "booking" : "bookings"}
                        </span>
                      </p>
                      {s.notes ? <p className="mt-1 text-xs text-slate-500">{s.notes}</p> : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCancelSession(s)}
                    disabled={busy === s.id}
                    className={pillSm.danger + " self-start"}
                  >
                    Cancel session
                  </button>
                </div>

                {s.bookings.length > 0 ? (
                  <ul className="mt-4 space-y-1.5">
                    {s.bookings.map((b) => (
                      <li
                        key={b.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-2.5 text-sm"
                      >
                        <div>
                          {b.slot_starts_at ? (
                            <span className="mr-2 rounded-full bg-white px-2 py-0.5 font-bold text-slate-900 ring-1 ring-inset ring-slate-200">
                              {formatNzTime(b.slot_starts_at)}
                            </span>
                          ) : null}
                          <span className="font-semibold text-slate-800">{b.buyer_name ?? "Buyer"}</span>
                          {b.buyer_phone ? (
                            <a href={`tel:${b.buyer_phone.replace(/\s+/g, "")}`} className={textLink + " ml-2"}>
                              {b.buyer_phone}
                            </a>
                          ) : null}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCancelBooking(b.id, b.buyer_name)}
                          disabled={busy === b.id}
                          className="text-xs font-semibold text-slate-500 underline underline-offset-2 hover:text-red-600 disabled:opacity-50"
                        >
                          Cancel booking
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
