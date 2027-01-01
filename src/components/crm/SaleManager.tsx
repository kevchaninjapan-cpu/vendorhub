"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { addSaleCondition, deleteSaleCondition, markSale, setSaleDate, startTracking, updateSaleCondition } from "@/lib/crm/sale-progress-actions";
import {
  CONDITION_KINDS,
  CONDITION_STATUSES,
  SALE_DISCLAIMER,
  addressedCount,
  attentionItems,
  conditionProblem,
  dateProblem,
  daysUntil,
  dueText,
  isSettled,
  journey,
  settlementDate,
  type Condition,
  type ConditionStatus,
  type DateField,
  type MarkField,
  type Sale,
} from "@/lib/crm/sale-progress";
import { formatDateOnly } from "@/lib/viewings/request-schema";
import { formatNzDate, formatNzTime } from "@/lib/viewings/time";
import { field, pillPrimary, pillSm } from "@/components/account/styles";

const box = "rounded-2xl bg-surface p-5 shadow-md";
const small = "rounded-full border border-slate-200 bg-surface px-3 py-1.5 text-sm font-semibold text-slate-700 shadow-sm focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15 disabled:opacity-60";

type Result = { ok: boolean; error?: string };

function useAct() {
  const router = useRouter();
  const [pending, start] = useTransition();
  function act(fn: () => Promise<Result>, success?: string) {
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

const SEVERITY_STYLE = { urgent: "bg-red-100 text-red-800", high: "bg-orange-100 text-orange-900", medium: "bg-amber-100 text-amber-900" } as const;
const SEVERITY_LABEL = { urgent: "Urgent", high: "High", medium: "Medium" } as const;
const STEP_STYLE = { done: "bg-emerald-600 text-white", current: "bg-sunday-purple text-white", upcoming: "bg-white text-slate-500 ring-1 ring-inset ring-slate-300" } as const;

export default function SaleManager({ sale, today }: { sale: Sale; today: string }) {
  const { pending, act } = useAct();
  const steps = journey(sale);
  const attention = attentionItems(sale, today);
  const settled = isSettled(sale);
  const canEdit = sale.full && sale.tracking;
  const { addressed, total } = addressedCount(sale.conditions);
  const settleOn = settlementDate(sale);
  const settleDays = daysUntil(settleOn, today);
  const unconditional = sale.unconditional_at !== null;

  return (
    <div className="space-y-6">
      <section className={box}>
        <p className="text-xs font-bold tracking-widest text-sunday-purple">ACCEPTED OFFER</p>
        <h2 className="mt-1 text-xl font-bold">{sale.listing_title}</h2>
        <p className="text-sm text-slate-600">
          {sale.buyer_name} &middot; NZ${sale.amount.toLocaleString("en-NZ")}
          {settleOn ? ` \u00b7 Settlement ${formatDateOnly(settleOn)}${settleDays !== null && !settled ? ` (${dueText(settleDays)})` : ""}` : ""}
        </p>
        {settled ? <p className="mt-2 rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">You recorded this sale as settled on {formatNzDate(sale.settlement_completed_at as string)}.</p> : null}
        <ol className="mt-4 grid gap-2 sm:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.key} className="rounded-xl bg-slate-50 p-3 text-sm">
              <span className={"mb-2 inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold " + STEP_STYLE[s.state]}>{s.state === "done" ? "\u2713" : i + 1}</span>
              <p className="font-bold">{s.label}</p>
              <p className="text-xs text-slate-600">{s.note}</p>
              <span className="sr-only">{s.state === "done" ? "Done" : s.state === "current" ? "Current step" : "Not yet"}</span>
            </li>
          ))}
        </ol>
      </section>

      {!sale.full ? (
        <p className="rounded-2xl bg-blue-50 p-5 text-sm text-slate-700">
          Tracking conditions, your deposit, the inspection and settlement, with reminders, comes with the Pro and Elite packs.{" "}
          <Link href="/pricing" className="font-bold text-sunday-purple underline">
            Compare packs
          </Link>
        </p>
      ) : null}

      {sale.full && !sale.tracking ? (
        <section className={box}>
          <h2 className="text-lg font-bold">Track this sale</h2>
          <p className="mt-1 text-sm text-slate-600">
            We will bring in the conditions and settlement date from the offer you accepted. You then add the dates from your agreement. We remind you before each one. You can change or remove anything.
          </p>
          <button type="button" disabled={pending} onClick={() => act(() => startTracking(sale.offer_id), "Tracking started")} className={pillPrimary + " mt-3"}>
            Start tracking
          </button>
        </section>
      ) : null}

      {attention.length > 0 ? (
        <section aria-labelledby="attention-heading" className={box}>
          <h2 id="attention-heading" className="text-lg font-bold">
            Needs your attention
          </h2>
          <ul className="mt-3 space-y-2">
            {attention.map((a) => (
              <li key={a.key} className="rounded-xl bg-white p-3 text-sm ring-1 ring-inset ring-slate-200">
                <span className={"mr-2 rounded-full px-2.5 py-0.5 text-xs font-bold " + SEVERITY_STYLE[a.severity]}>{SEVERITY_LABEL[a.severity]}</span>
                <span className="font-semibold">{a.title}</span>
                <p className="mt-1 text-xs text-slate-600">{a.detail}</p>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {canEdit ? (
        <>
          <section aria-labelledby="conditions-heading" className={box + " space-y-3"}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="conditions-heading" className="text-lg font-bold">
                Conditions
              </h2>
              <p className="text-sm text-slate-600">{total === 0 ? "None tracked yet" : `${addressed} of ${total} satisfied or waived`}</p>
            </div>
            <p className="text-xs text-slate-600">Use the dates from your agreement, as your lawyer confirms them. Changing a status here does not make the sale unconditional.</p>
            {sale.conditions.length > 0 ? (
              <ul className="space-y-2">
                {sale.conditions.map((c) => (
                  <ConditionRow key={c.id} c={c} offerId={sale.offer_id} today={today} pending={pending} act={act} />
                ))}
              </ul>
            ) : null}
            <AddCondition offerId={sale.offer_id} today={today} pending={pending} act={act} />
          </section>

          <section aria-labelledby="milestones-heading" className={box + " space-y-3"}>
            <h2 id="milestones-heading" className="text-lg font-bold">
              Deposit, inspection and settlement
            </h2>
            <Milestone
              name="Deposit"
              help="The date your agreement says the deposit is due. It goes to your lawyer's trust account. Record it once your lawyer confirms it has arrived."
              field="deposit_expected_on"
              date={sale.deposit_expected_on}
              doneAt={sale.deposit_received_at}
              doneLabel="Recorded as received"
              markField="deposit_received"
              offerId={sale.offer_id}
              today={today}
              pending={pending}
              act={act}
            />
            <Milestone
              name="Pre-settlement inspection"
              help="When the buyer will check the property before settlement."
              field="inspection_on"
              date={sale.inspection_on}
              doneAt={sale.inspection_done_at}
              doneLabel="Done"
              markField="inspection_done"
              offerId={sale.offer_id}
              today={today}
              pending={pending}
              act={act}
            />
            <Milestone
              name="Settlement"
              help={sale.settlement_on ? "The settlement date you recorded." : "Shown from the accepted offer. Change it if your agreement says a different date."}
              field="settlement_on"
              date={settleOn}
              doneAt={sale.settlement_completed_at}
              doneLabel="Settlement completed"
              markField="settlement_completed"
              offerId={sale.offer_id}
              today={today}
              pending={pending}
              act={act}
              markDisabled={!unconditional && !settled}
              markHint="You can record this once the sale is marked unconditional."
            />
          </section>
        </>
      ) : null}

      <section className={box}>
        <h2 className="text-lg font-bold">Unconditional</h2>
        {unconditional ? (
          <p className="mt-1 text-sm text-slate-700">You marked this sale unconditional on {formatNzDate(sale.unconditional_at as string)}.</p>
        ) : (
          <p className="mt-1 text-sm text-slate-700">
            This has not been marked unconditional. Your lawyer confirms when the agreement is unconditional. Then you mark it on{" "}
            <Link href="/account/listings" className="font-bold text-sunday-purple underline">
              My listings
            </Link>
            . VendorHub never does this for you.
          </p>
        )}
      </section>

      {sale.events.length > 0 ? (
        <section className={box}>
          <h2 className="text-lg font-bold">History</h2>
          <ol className="mt-3 space-y-2">
            {sale.events.slice(0, 20).map((e, i) => (
              <li key={`${e.created_at}:${i}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 text-sm ring-1 ring-inset ring-slate-200">
                <span>{e.detail}</span>
                <span className="text-xs text-slate-600">
                  {formatNzDate(e.created_at)}, {formatNzTime(e.created_at)}
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      <p className="rounded-2xl bg-sunday-butter p-4 text-sm text-slate-800">{SALE_DISCLAIMER}</p>
    </div>
  );
}

type Act = (fn: () => Promise<Result>, success?: string) => void;

function ConditionRow({ c, offerId, today, pending, act }: { c: Condition; offerId: string; today: string; pending: boolean; act: Act }) {
  const [due, setDue] = useState(c.due_on ?? "");
  const days = c.status === "pending" ? daysUntil(c.due_on, today) : null;
  const changed = due !== (c.due_on ?? "");

  function saveDue() {
    const problem = dateProblem(due, today);
    if (problem || due === "") return toast.error(problem ?? "Choose a date.");
    act(() => updateSaleCondition(offerId, c.id, null, due, false), "Date saved");
  }

  return (
    <li className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-inset ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words font-semibold">{c.label}</p>
          <p className="text-xs text-slate-600">
            {c.due_on ? `Due ${formatDateOnly(c.due_on)}` : "No due date"}
            {days !== null ? ` \u00b7 ${dueText(days)}` : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`status-${c.id}`}>
            Status of {c.label}
          </label>
          <select id={`status-${c.id}`} value={c.status} disabled={pending} onChange={(e) => act(() => updateSaleCondition(offerId, c.id, e.target.value as ConditionStatus, null, false))} className={small}>
            {CONDITION_STATUSES.map((s) => (
              <option key={s.key} value={s.key}>
                {s.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={pending}
            onClick={() => {
              if (window.confirm(`Remove "${c.label}"?`)) act(() => deleteSaleCondition(offerId, c.id), "Condition removed");
            }}
            className="text-lg leading-none text-slate-400 hover:text-red-600"
            aria-label={`Remove ${c.label}`}
          >
            &times;
          </button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`due-${c.id}`}>
          Due date for {c.label}
        </label>
        <input id={`due-${c.id}`} type="date" value={due} onChange={(e) => setDue(e.target.value)} className={field + " w-auto"} />
        <button type="button" disabled={pending || !changed || due === ""} onClick={saveDue} className={pillSm.primary}>
          Save date
        </button>
        {c.due_on ? (
          <button type="button" disabled={pending} onClick={() => act(() => updateSaleCondition(offerId, c.id, null, null, true), "Date cleared")} className="text-xs font-semibold text-slate-500 underline underline-offset-2">
            Clear date
          </button>
        ) : null}
      </div>
    </li>
  );
}

function AddCondition({ offerId, today, pending, act }: { offerId: string; today: string; pending: boolean; act: Act }) {
  const [kind, setKind] = useState("finance");
  const [label, setLabel] = useState("");
  const [due, setDue] = useState("");

  function add() {
    const problem = conditionProblem(kind, label, due, today);
    if (problem) return toast.error(problem);
    act(async () => {
      const res = await addSaleCondition(offerId, kind, label, due);
      if (res.ok) {
        setLabel("");
        setDue("");
      }
      return res;
    }, "Condition added");
  }

  return (
    <div className="space-y-2 rounded-xl bg-slate-50 p-3">
      <p className="text-sm font-bold">Add a condition</p>
      <div className="flex flex-wrap gap-2">
        <label className="sr-only" htmlFor="new-kind">
          Type of condition
        </label>
        <select id="new-kind" value={kind} onChange={(e) => setKind(e.target.value)} className={small}>
          {CONDITION_KINDS.map((k) => (
            <option key={k.key} value={k.key}>
              {k.label}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="new-label">
          Describe the condition
        </label>
        <input id="new-label" value={label} maxLength={100} onChange={(e) => setLabel(e.target.value)} placeholder={kind === "other" ? "Describe the condition" : "Optional description"} className={field + " min-w-[12rem] flex-1"} />
        <label className="sr-only" htmlFor="new-due">
          Due date
        </label>
        <input id="new-due" type="date" value={due} onChange={(e) => setDue(e.target.value)} className={field + " w-auto"} />
        <button type="button" disabled={pending} onClick={add} className={pillPrimary}>
          Add
        </button>
      </div>
    </div>
  );
}

function Milestone(props: {
  name: string;
  help: string;
  field: DateField;
  date: string | null;
  doneAt: string | null;
  doneLabel: string;
  markField: MarkField;
  offerId: string;
  today: string;
  pending: boolean;
  act: Act;
  markDisabled?: boolean;
  markHint?: string;
}) {
  const { name, help, field: f, date, doneAt, doneLabel, markField, offerId, today, pending, act, markDisabled, markHint } = props;
  const [value, setValue] = useState(date ?? "");
  const days = doneAt === null ? daysUntil(date, today) : null;
  const changed = value !== (date ?? "");

  function save(next: string) {
    const problem = dateProblem(next, today);
    if (problem) return toast.error(problem);
    act(() => setSaleDate(offerId, f, next), next === "" ? "Date cleared" : "Date saved");
  }

  return (
    <div className="space-y-2 rounded-xl bg-white p-3 ring-1 ring-inset ring-slate-200">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">{name}</p>
        <p className="text-xs text-slate-600">
          {doneAt ? `${doneLabel} ${formatNzDate(doneAt)}` : date ? `${formatDateOnly(date)}${days !== null ? ` \u00b7 ${dueText(days)}` : ""}` : "No date set"}
        </p>
      </div>
      <p className="text-xs text-slate-600">{help}</p>
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={`m-${f}`}>
          {name} date
        </label>
        <input id={`m-${f}`} type="date" value={value} onChange={(e) => setValue(e.target.value)} className={field + " w-auto"} />
        <button type="button" disabled={pending || !changed || value === ""} onClick={() => save(value)} className={pillSm.primary}>
          Save date
        </button>
        {date && f !== "settlement_on" ? (
          <button type="button" disabled={pending} onClick={() => save("")} className="text-xs font-semibold text-slate-500 underline underline-offset-2">
            Clear date
          </button>
        ) : null}
        <label className="ml-auto flex items-center gap-2 text-sm">
          <input type="checkbox" checked={doneAt !== null} disabled={pending || (markDisabled === true && doneAt === null)} onChange={(e) => act(() => markSale(offerId, markField, e.target.checked))} className="h-4 w-4 accent-sunday-purple" />
          {doneLabel}
        </label>
      </div>
      {markDisabled && doneAt === null && markHint ? <p className="text-xs text-slate-600">{markHint}</p> : null}
    </div>
  );
}
