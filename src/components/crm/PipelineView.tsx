"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ActionResult } from "@/lib/documents/schema";
import { addTask, deleteTask, setTaskDone, updateLead } from "@/lib/crm/actions";
import LeadEmailComposer from "./LeadEmailComposer";
import InterestPill from "./InterestPill";
import LostReasonPicker from "./LostReasonPicker";
import { formatNzDate } from "@/lib/viewings/time";
import { formatDateOnly } from "@/lib/viewings/request-schema";
import { field, pillPrimary, pillSm, textLink } from "@/components/account/styles";

export type Stage = "enquired" | "viewing_booked" | "viewed" | "offer_made" | "negotiating" | "accepted" | "lost";
export type Task = { id: string; title: string; due_on: string; done: boolean };
export type Lead = {
  listing_id: string;
  buyer_id: string;
  listing_title: string;
  full: boolean;
  name: string;
  phone: string | null;
  auto_stage: Stage;
  stage: Stage;
  stage_is_manual: boolean;
  temperature: "hot" | "warm" | "cold" | null;
  notes: string | null;
  last_contact_at: string | null;
  conversation_id: string | null;
  offer_status: string | null;
  offer_amount: number | null;
  offer_by: "buyer" | "seller" | null;
  tasks: Task[];
  interest_level?: "hot" | "warm" | "cold" | "none" | null;
  interest_source?: string | null;
  lost_reason?: string | null;
};
export type DueTask = { id: string; title: string; due_on: string; listing_id: string; buyer_id: string; overdue: boolean };
export type PipelineData = {
  today: string;
  listings: { id: string; title: string; tier: string; full: boolean }[];
  leads: Lead[];
  due: DueTask[];
};

const STAGES: { key: Stage; label: string }[] = [
  { key: "enquired", label: "Enquired" },
  { key: "viewing_booked", label: "Viewing booked" },
  { key: "viewed", label: "Viewed" },
  { key: "offer_made", label: "Offer made" },
  { key: "negotiating", label: "Negotiating" },
  { key: "accepted", label: "Accepted" },
  { key: "lost", label: "Lost" },
];
const STAGE_LABEL = Object.fromEntries(STAGES.map((s) => [s.key, s.label])) as Record<Stage, string>;

// Lead temperature. These are status colours, so they stay standard.
const TEMP: Record<"hot" | "warm" | "cold", { label: string; cls: string }> = {
  hot: { label: "Hot", cls: "bg-red-50 text-red-700 ring-red-200/70" },
  warm: { label: "Warm", cls: "bg-amber-50 text-amber-800 ring-amber-200/70" },
  cold: { label: "Cold", cls: "bg-sky-50 text-sky-800 ring-sky-200/70" },
};

const leadKey = (l: { listing_id: string; buyer_id: string }) => `${l.listing_id}:${l.buyer_id}`;
const money = (n: number) => "NZ$" + Number(n).toLocaleString("en-NZ");
const smallLabel = "text-xs font-bold uppercase tracking-widest text-slate-500";
const smallField =
  "rounded-full border border-slate-200 bg-surface px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15 disabled:opacity-60";

function TempPill({ t }: { t: "hot" | "warm" | "cold" }) {
  return (
    <span className={"rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset " + TEMP[t].cls}>{TEMP[t].label}</span>
  );
}

function useAct() {
  const router = useRouter();
  const [pending, start] = useTransition();
  function act(fn: () => Promise<ActionResult<null>>, success?: string) {
    start(async () => {
      const res = await fn();
      if (!res.ok) {
        toast.error(res.error ?? "Something went wrong.");
        return;
      }
      if (success) toast.success(success);
      router.refresh();
    });
  }
  return { pending, act };
}

export default function PipelineView({ data }: { data: PipelineData }) {
  const [listing, setListing] = useState("all");
  const [view, setView] = useState<"list" | "board">("list");
  const [open, setOpen] = useState<string | null>(null);

  const leads = useMemo(
    () => (listing === "all" ? data.leads : data.leads.filter((l) => l.listing_id === listing)),
    [data.leads, listing]
  );
  const byKey = useMemo(() => new Map(data.leads.map((l) => [leadKey(l), l])), [data.leads]);
  const anyFull = data.listings.some((l) => l.full);

  if (data.leads.length === 0) {
    return (
      <div className="rounded-[28px] bg-sunday-peach-soft p-12 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">
          👥
        </div>
        <h2 className="text-xl">No buyers yet</h2>
        <p className="mx-auto mt-2 max-w-md text-slate-600">
          When buyers enquire, book a viewing or make an offer on your listings, they&apos;ll appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {data.due.length > 0 ? <DuePanel due={data.due} byKey={byKey} today={data.today} /> : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          aria-label="Choose a listing"
          value={listing}
          onChange={(e) => setListing(e.target.value)}
          className="h-10 rounded-full border border-slate-200 bg-surface px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15"
        >
          <option value="all">All listings ({data.leads.length} buyers)</option>
          {data.listings.map((l) => (
            <option key={l.id} value={l.id}>
              {l.title}
            </option>
          ))}
        </select>

        <div
          role="group"
          aria-label="Pipeline view"
          className="inline-flex gap-1 rounded-full bg-surface p-1 shadow-sm ring-1 ring-inset ring-slate-200"
        >
          {(["list", "board"] as const).map((v) => {
            const locked = v === "board" && !anyFull;
            return (
              <button
                key={v}
                type="button"
                aria-pressed={view === v}
                onClick={() => setView(v)}
                disabled={locked}
                title={locked ? "The board comes with Pro and Elite" : ""}
                className={
                  "rounded-full px-4 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 " +
                  (view === v ? "bg-sunday-purple text-white shadow-sm" : "text-slate-600 hover:text-sunday-purple")
                }
              >
                {v === "list" ? "List" : "Board"}
              </button>
            );
          })}
        </div>
      </div>

      {view === "board" ? (
        <Board
          leads={leads.filter((l) => l.full)}
          showListing={listing === "all"}
          onDetails={(k) => {
            setView("list");
            setOpen(k);
          }}
        />
      ) : leads.length === 0 ? (
        <p className="rounded-2xl bg-slate-50 p-8 text-center text-sm text-slate-600">No buyers on this listing yet.</p>
      ) : (
        <ul className="space-y-3">
          {leads.map((l) => (
            <LeadCard
              key={leadKey(l)}
              lead={l}
              today={data.today}
              showListing={listing === "all"}
              isOpen={open === leadKey(l)}
              onToggle={() => setOpen(open === leadKey(l) ? null : leadKey(l))}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function DuePanel({ due, byKey, today }: { due: DueTask[]; byKey: Map<string, Lead>; today: string }) {
  const { pending, act } = useAct();
  return (
    <section className="rounded-2xl bg-sunday-butter p-6 shadow-sm">
      <h2 className="text-lg font-bold">Follow up today</h2>
      <ul className="mt-3 space-y-2">
        {due.map((t) => {
          const lead = byKey.get(leadKey(t));
          return (
            <li key={t.id} className="flex items-start gap-3 rounded-xl bg-white/70 px-4 py-3 text-sm">
              <input
                type="checkbox"
                disabled={pending}
                onChange={() => act(() => setTaskDone(t.id, true), "Task done")}
                className="mt-0.5 h-4 w-4 accent-sunday-purple"
                aria-label="Mark done"
              />
              <div>
                <p className="font-semibold text-slate-900">{t.title}</p>
                <p className="text-xs text-slate-600">
                  {lead ? `${lead.name} \u00b7 ${lead.listing_title}` : ""}
                  {" \u00b7 "}
                  <span className={t.overdue ? "font-bold text-red-700" : ""}>
                    {t.due_on === today ? "Due today" : `Overdue since ${formatDateOnly(t.due_on)}`}
                  </span>
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Board({
  leads,
  showListing,
  onDetails,
}: {
  leads: Lead[];
  showListing: boolean;
  onDetails: (key: string) => void;
}) {
  const { pending, act } = useAct();

  if (leads.length === 0) {
    return (
      <p className="rounded-2xl bg-slate-50 p-8 text-center text-sm text-slate-600">
        The board shows buyers on your Pro and Elite listings.
      </p>
    );
  }

  return (
    <div className="grid auto-cols-[minmax(14rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2">
      {STAGES.map((s) => {
        const col = leads.filter((l) => l.stage === s.key);
        return (
          <div key={s.key} className="rounded-2xl bg-surface-2 p-3">
            <p className="flex items-center justify-between px-1 text-xs font-bold uppercase tracking-widest text-slate-600">
              {s.label}
              <span className="rounded-full bg-white px-2 py-0.5 text-slate-700">{col.length}</span>
            </p>
            <ul className="mt-3 space-y-2">
              {col.map((l) => (
                <li key={leadKey(l)} className="rounded-xl bg-surface p-3 text-sm shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-bold text-slate-900">{l.name}</p>
                    <span className="flex flex-col items-end gap-1">
                        {l.temperature ? <TempPill t={l.temperature} /> : null}
                        <InterestPill lead={l} />
                      </span>
                  </div>
                  {showListing ? <p className="truncate text-xs text-slate-500">{l.listing_title}</p> : null}
                  <select
                    value={l.stage}
                    disabled={pending}
                    onChange={(e) => act(() => updateLead(l.listing_id, l.buyer_id, { stage: e.target.value }))}
                    className={smallField + " mt-2 w-full text-xs"}
                    aria-label="Move to stage"
                  >
                    {STAGES.map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={() => onDetails(leadKey(l))} className={textLink + " mt-2 text-xs"}>
                    Details
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

function LeadCard({
  lead,
  today,
  showListing,
  isOpen,
  onToggle,
}: {
  lead: Lead;
  today: string;
  showListing: boolean;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const { pending, act } = useAct();
  const [notes, setNotes] = useState(lead.notes ?? "");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDue, setTaskDue] = useState(today);

  const offerText =
    lead.offer_amount != null && lead.offer_status
      ? `${money(lead.offer_amount)}${lead.offer_by === "seller" ? " (your counter)" : ""} \u00b7 ${lead.offer_status}`
      : null;

  return (
    <li className={"rounded-2xl bg-surface p-5 shadow-md transition " + (isOpen ? "ring-2 ring-sunday-purple/30" : "")}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="flex w-full flex-wrap items-start justify-between gap-3 text-left"
      >
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-base font-bold text-slate-900">{lead.name}</p>
            {lead.temperature ? <TempPill t={lead.temperature} /> : null}
              <InterestPill lead={lead} />
          </div>
          {showListing ? <p className="truncate text-sm text-slate-500">{lead.listing_title}</p> : null}
          <p className="mt-1 text-xs text-slate-500">
            {lead.last_contact_at ? `Last contact ${formatNzDate(lead.last_contact_at)}` : "No contact yet"}
            {offerText ? ` \u00b7 Offer ${offerText}` : ""}
          </p>
        </div>
        <span className="flex items-center gap-2">
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-sunday-purple ring-1 ring-inset ring-blue-200/70">
            {STAGE_LABEL[lead.stage]}
            {lead.stage_is_manual ? " (set by you)" : ""}
          </span>
          <span aria-hidden="true" className={"text-slate-400 transition " + (isOpen ? "rotate-180" : "")}>
            ▾
          </span>
        </span>
      </button>

      <div className="mt-3 flex flex-wrap gap-2">
        {lead.conversation_id ? (
          <Link href={`/account/messages/${lead.conversation_id}`} className={pillSm.outline}>
            💬 Message
          </Link>
        ) : null}
        {lead.offer_status ? (
          <Link href="/account/offers" className={pillSm.outline}>
            Offers
          </Link>
        ) : null}
        {lead.phone ? (
          <a href={`tel:${lead.phone.replace(/\s+/g, "")}`} className={pillSm.outline}>
            📞 Call {lead.phone}
          </a>
        ) : null}
      </div>

      {isOpen ? (
        <div className="mt-5 space-y-5 border-t border-slate-200/70 pt-5">
          <div>
            <p className={smallLabel}>Label</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {(["hot", "warm", "cold"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  disabled={pending}
                  aria-pressed={lead.temperature === t}
                  onClick={() => act(() => updateLead(lead.listing_id, lead.buyer_id, { temperature: t }))}
                  className={
                    "rounded-full px-4 py-1.5 text-xs font-bold ring-1 ring-inset transition " +
                    (lead.temperature === t
                      ? TEMP[t].cls
                      : "bg-white text-slate-700 ring-slate-200 hover:ring-sunday-purple")
                  }
                >
                  {TEMP[t].label}
                </button>
              ))}
              {lead.temperature ? (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => act(() => updateLead(lead.listing_id, lead.buyer_id, { temperature: "none" }))}
                  className="text-xs font-semibold text-slate-500 underline underline-offset-2"
                >
                  Clear
                </button>
              ) : null}
            </div>
          </div>

          <div>
            <p className={smallLabel}>Notes (only you see these)</p>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              maxLength={4000}
              rows={3}
              className={field + " mt-2 resize-y"}
              placeholder="e.g. Pre-approved, wants to settle before March"
            />
            <button
              type="button"
              disabled={pending || notes === (lead.notes ?? "")}
              onClick={() => act(() => updateLead(lead.listing_id, lead.buyer_id, { notes }), "Notes saved")}
              className={pillSm.primary + " mt-2"}
            >
              Save notes
            </button>
          </div>

          {lead.full ? (
            <>
              <div>
                <p className={smallLabel}>Stage</p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <select
                    value={lead.stage}
                    disabled={pending}
                    onChange={(e) => act(() => updateLead(lead.listing_id, lead.buyer_id, { stage: e.target.value }))}
                    className={smallField}
                    aria-label="Stage"
                  >
                    {STAGES.map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                  {lead.stage_is_manual ? (
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => act(() => updateLead(lead.listing_id, lead.buyer_id, { clearStage: true }))}
                      className="text-xs font-semibold text-slate-500 underline underline-offset-2"
                    >
                      Back to automatic ({STAGE_LABEL[lead.auto_stage]})
                    </button>
                  ) : (
                    <span className="text-xs text-slate-500">Updates automatically</span>
                  )}
                </div>
              </div>

              {lead.stage === "lost" ? <LostReasonPicker listingId={lead.listing_id} kind="native" contactId={lead.buyer_id} current={lead.lost_reason ?? ""} /> : null}
                <LeadEmailComposer
                  listingId={lead.listing_id}
                  buyerId={lead.buyer_id}
                  buyerName={lead.name}
                  listingTitle={lead.listing_title}
                />

              <div>
                <p className={smallLabel}>Follow-ups</p>
                {lead.tasks.length > 0 ? (
                  <ul className="mt-2 space-y-1.5">
                    {lead.tasks.map((t) => (
                      <li key={t.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm">
                        <input
                          type="checkbox"
                          checked={t.done}
                          disabled={pending}
                          onChange={(e) => act(() => setTaskDone(t.id, e.target.checked))}
                          className="h-4 w-4 accent-sunday-purple"
                          aria-label="Done"
                        />
                        <span className={"flex-1 " + (t.done ? "text-slate-400 line-through" : "text-slate-800")}>
                          {t.title}
                        </span>
                        <span
                          className={
                            !t.done && t.due_on < today ? "text-xs font-bold text-red-700" : "text-xs text-slate-500"
                          }
                        >
                          {formatDateOnly(t.due_on)}
                        </span>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => act(() => deleteTask(t.id))}
                          className="text-lg leading-none text-slate-400 hover:text-red-600"
                          aria-label="Delete task"
                        >
                          &times;
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="mt-3 flex flex-wrap gap-2">
                  <input
                    value={taskTitle}
                    onChange={(e) => setTaskTitle(e.target.value)}
                    maxLength={200}
                    aria-label="New follow-up"
                    placeholder="e.g. Call about second viewing"
                    className={field + " min-w-[14rem] flex-1"}
                  />
                  <input
                    type="date"
                    value={taskDue}
                    min={today}
                    onChange={(e) => setTaskDue(e.target.value)}
                    aria-label="Due date"
                    className={field + " w-auto"}
                  />
                  <button
                    type="button"
                    disabled={pending || !taskTitle.trim()}
                    onClick={() =>
                      act(async () => {
                        const res = await addTask(lead.listing_id, lead.buyer_id, taskTitle, taskDue);
                        if (res.ok) setTaskTitle("");
                        return res;
                      }, "Follow-up added")
                    }
                    className={pillPrimary}
                  >
                    Add
                  </button>
                </div>
                <p className="mt-2 text-xs text-slate-500">We&apos;ll email you on the morning a follow-up is due.</p>
              </div>
            </>
          ) : (
            <p className="rounded-xl bg-blue-50 p-4 text-sm text-slate-700">
              Pipeline stages, follow-up tasks and reminder emails come with the Pro and Elite packs.{" "}
              <Link href="/pricing" className={textLink}>
                Compare packs
              </Link>
            </p>
          )}
        </div>
      ) : null}
    </li>
  );
}
