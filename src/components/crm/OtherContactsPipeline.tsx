"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { addContactTask, deleteContactTask, setContactStage, setContactTaskDone } from "@/lib/crm/pipeline-actions";
import { STAGES, defaultTaskDue, nzToday, taskProblem, type ExtraLead, type Extras, type Stage } from "@/lib/crm/pipeline";
import { levelLabel } from "@/lib/crm/interest";
import { sourceLabels } from "@/lib/crm/buyer-contacts";
import { formatNzDate } from "@/lib/viewings/time";
import { formatDateOnly } from "@/lib/viewings/request-schema";
import { field, pillPrimary } from "@/components/account/styles";
import LostReasonPicker from "./LostReasonPicker";

const smallField =
  "rounded-full border border-slate-200 bg-surface px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15 disabled:opacity-60";

function useAct() {
  const router = useRouter();
  const [pending, start] = useTransition();
  function act(fn: () => Promise<{ ok: boolean; error?: string }>, success?: string) {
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

// Contacts who emailed, or that the seller added by hand, shown beside the registered buyers above.
// They get a stage the seller sets, and follow-up tasks. Their activity cannot be tied to a document or
// a viewing, so they have no automatic stage and no automatic level.
export default function OtherContactsPipeline({ extras }: { extras: Extras }) {
  const { leads, due, today } = extras;
  if (leads.length === 0) return null;
  const nameOf = new Map(leads.map((l) => [`${l.kind}:${l.contact_id}`, l]));

  return (
    <section aria-labelledby="other-contacts-heading" className="space-y-4">
      <div>
        <h2 id="other-contacts-heading" className="text-xl font-bold">
          Email and added contacts
        </h2>
        <p className="text-sm text-slate-600">
          People who emailed you, and contacts you added yourself, on your Pro and Elite listings. You set their stage. Their sender details are unverified.
        </p>
      </div>

      {due.length > 0 ? (
        <div className="rounded-2xl bg-sunday-butter p-4 shadow-sm">
          <h3 className="font-bold">Follow up today</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {due.map((t) => {
              const l = nameOf.get(`${t.kind}:${t.contact_id}`);
              return (
                <li key={t.id}>
                  <span className="font-semibold">{t.title}</span>
                  {l ? ` - ${l.name}` : ""} <span className={t.overdue ? "font-bold text-red-700" : ""}>{t.due_on === today ? "(due today)" : `(overdue since ${formatDateOnly(t.due_on)})`}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}

      <ul className="space-y-3">
        {leads.map((l) => (
          <ContactCard key={`${l.kind}:${l.contact_id}`} lead={l} today={today || nzToday()} />
        ))}
      </ul>
    </section>
  );
}

function ContactCard({ lead, today }: { lead: ExtraLead; today: string }) {
  const { pending, act } = useAct();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState(() => defaultTaskDue());
  const open = lead.tasks.filter((t) => !t.done).length;
  const sources = lead.sources.map((s) => sourceLabels[s] ?? s).join(", ");

  function add() {
    const problem = taskProblem(title, due, today);
    if (problem) return toast.error(problem);
    act(async () => {
      const res = await addContactTask(lead.listing_id, lead.kind, lead.contact_id, title, due);
      if (res.ok) setTitle("");
      return res;
    }, "Follow-up added");
  }

  return (
    <li className="space-y-3 rounded-2xl bg-surface p-5 shadow-md">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="break-all text-base font-bold text-slate-900">{lead.name}</p>
          <p className="truncate text-sm text-slate-500">{lead.listing_title}</p>
          <p className="mt-1 text-xs text-slate-600">
            {lead.kind === "external" ? "Emailed you" : "Added by you"}
            {sources ? ` \u00b7 ${sources}` : ""}
            {lead.last_contact_at ? ` \u00b7 ${formatNzDate(lead.last_contact_at)}` : ""}
            {lead.interest !== "none" ? ` \u00b7 Your label: ${levelLabel(lead.interest)}` : ""}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <label className="sr-only" htmlFor={`stage-${lead.contact_id}`}>
            Stage
          </label>
          <select
            id={`stage-${lead.contact_id}`}
            value={lead.stage}
            disabled={pending}
            onChange={(e) => act(() => setContactStage(lead.listing_id, lead.kind, lead.contact_id, e.target.value as Stage, false))}
            className={smallField}
          >
            {STAGES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          {lead.stage !== "enquired" ? (
            <button type="button" disabled={pending} onClick={() => act(() => setContactStage(lead.listing_id, lead.kind, lead.contact_id, "enquired", true))} className="text-xs font-semibold text-slate-500 underline underline-offset-2">
              Back to Enquired
            </button>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-3 text-sm">
        <Link href={`/account/contacts/${lead.listing_id}/${lead.kind}/${lead.contact_id}`} className="font-bold text-sunday-purple hover:underline">
          Open profile
        </Link>
        {lead.kind === "external" ? (
          <Link href={`/account/messages/external/${lead.contact_id}`} className="font-bold text-sunday-purple hover:underline">
            Open emails
          </Link>
        ) : null}
        {lead.phone ? (
          <a href={`tel:${lead.phone.replace(/\s+/g, "")}`} className="font-bold text-sunday-purple hover:underline">
            Call {lead.phone}
          </a>
        ) : null}
      </div>

      {lead.stage === "lost" ? <LostReasonPicker listingId={lead.listing_id} kind={lead.kind} contactId={lead.contact_id} current={lead.lost_reason ?? ""} /> : null}

      <details>
        <summary className="cursor-pointer text-sm font-bold">Follow-ups{open > 0 ? ` (${open} open)` : ""}</summary>
        {lead.tasks.length > 0 ? (
          <ul className="mt-2 space-y-1.5">
            {lead.tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 text-sm">
                <input
                  type="checkbox"
                  checked={t.done}
                  disabled={pending}
                  onChange={(e) => act(() => setContactTaskDone(t.id, e.target.checked))}
                  className="h-4 w-4 accent-sunday-purple"
                  aria-label="Done"
                />
                <span className={"flex-1 " + (t.done ? "text-slate-400 line-through" : "text-slate-800")}>{t.title}</span>
                <span className={!t.done && t.due_on < today ? "text-xs font-bold text-red-700" : "text-xs text-slate-500"}>{formatDateOnly(t.due_on)}</span>
                <button type="button" disabled={pending} onClick={() => act(() => deleteContactTask(t.id))} className="text-lg leading-none text-slate-400 hover:text-red-600" aria-label="Delete task">
                  &times;
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="mt-3 flex flex-wrap gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} aria-label="New follow-up" placeholder="e.g. Call about a viewing" className={field + " min-w-[14rem] flex-1"} />
          <input type="date" value={due} min={today} onChange={(e) => setDue(e.target.value)} aria-label="Due date" className={field + " w-auto"} />
          <button type="button" disabled={pending || !title.trim()} onClick={add} className={pillPrimary}>
            Add
          </button>
        </div>
        <p className="mt-2 text-xs text-slate-500">We will email you on the morning a follow-up is due.</p>
      </details>
    </li>
  );
}
