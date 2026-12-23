"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { getLeadEmailStatus, sendLeadEmail } from "@/lib/crm/email";
import {
  EMAIL_TEMPLATES,
  MAX_BODY,
  MAX_SUBJECT,
  PLACEHOLDER,
  TEMPLATE_LABELS,
  templateText,
  type EmailTemplate,
  type LeadEmailStatus,
} from "@/lib/crm/email-schema";
import { formatNzDate, formatNzTime } from "@/lib/viewings/time";

type Props = { listingId: string; buyerId: string; buyerName: string; listingTitle: string };

// Sunday-theme classes used in this component
const label = "text-xs font-bold uppercase tracking-widest text-sunday-purple";
const fieldLabel = "text-sm font-bold text-slate-900";
const input =
  "mt-1.5 w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-base text-slate-900 shadow-sm outline-none transition hover:border-slate-300 focus:border-sunday-purple focus:ring-4 focus:ring-sunday-purple/15 sm:text-sm";
const btnPrimary =
  "inline-flex h-10 items-center rounded-full bg-sunday-purple px-5 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40";
const btnSecondary =
  "inline-flex h-10 items-center rounded-full border border-slate-200 bg-white px-5 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple";

export default function LeadEmailComposer({ listingId, buyerId, buyerName, listingTitle }: Props) {
  const firstName = buyerName && buyerName !== "Buyer" ? buyerName.trim().split(/\s+/)[0] : "there";
  const start = templateText("after_viewing", firstName, listingTitle);

  const [status, setStatus] = useState<LeadEmailStatus | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [open, setOpen] = useState(false);
  const [template, setTemplate] = useState<EmailTemplate>("after_viewing");
  const [subject, setSubject] = useState(start.subject);
  const [body, setBody] = useState(start.body);
  const [pending, run] = useTransition();

  useEffect(() => {
    let alive = true;
    getLeadEmailStatus(listingId, buyerId).then((res) => {
      if (!alive) return;
      if (res.ok) {
        setStatus(res.data);
        setLoadError(null);
      } else {
        setLoadError(res.error ?? "Couldn't check email settings.");
      }
    });
    return () => {
      alive = false;
    };
  }, [listingId, buyerId, version]);

  function pick(t: EmailTemplate) {
    const x = templateText(t, firstName, listingTitle);
    setTemplate(t);
    setSubject(x.subject);
    setBody(x.body);
  }

  const hasPlaceholder = PLACEHOLDER.test(subject) || PLACEHOLDER.test(body);
  const tooLong = subject.length > MAX_SUBJECT || body.length > MAX_BODY;
  const empty = !subject.trim() || !body.trim();

  function send() {
    run(async () => {
      const res = await sendLeadEmail(listingId, buyerId, template, subject, body);
      if (!res.ok) {
        toast.error(res.error ?? "Couldn't send the email.");
        return;
      }
      toast.success(
        res.data.emailed
          ? "Email sent. A copy is in your messages."
          : "Saved to your messages, but the email couldn't be sent."
      );
      setOpen(false);
      setVersion((v) => v + 1);
    });
  }

  return (
    <div>
      <p className={label}>Email this buyer</p>

      {!status && !loadError ? <p className="mt-1 text-sm text-slate-600">Checking&hellip;</p> : null}
      {loadError ? <p className="mt-1 text-sm text-rose-700">{loadError}</p> : null}

      {status && status.reason === "opted_out" ? (
        <p className="mt-1 text-sm text-slate-600">
          This buyer has asked not to receive emails about this listing. You can still use Messages.
        </p>
      ) : null}
      {status && status.reason === "no_email" ? (
        <p className="mt-1 text-sm text-slate-600">This buyer can&apos;t be emailed. Use Messages instead.</p>
      ) : null}
      {status && status.reason === "rate_limited" && status.next_allowed_at ? (
        <p className="mt-1 text-sm text-slate-600">
          You emailed this buyer recently. You can email them again from {formatNzTime(status.next_allowed_at)},{" "}
          {formatNzDate(status.next_allowed_at)}.
        </p>
      ) : null}

      {status && status.allowed && !open ? (
        <button type="button" onClick={() => setOpen(true)} className={"mt-2 " + btnSecondary}>
          Write an email
        </button>
      ) : null}

      {status && status.allowed && open ? (
        <div className="mt-2 space-y-3 rounded-2xl bg-slate-50 p-4">
          <label className="block">
            <span className={fieldLabel}>Type</span>
            <select value={template} onChange={(e) => pick(e.target.value as EmailTemplate)} className={input}>
              {EMAIL_TEMPLATES.map((t) => (
                <option key={t} value={t}>
                  {TEMPLATE_LABELS[t]}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className={fieldLabel}>Subject</span>
            <input
              value={subject}
              maxLength={MAX_SUBJECT}
              onChange={(e) => setSubject(e.target.value)}
              className={input}
            />
          </label>

          <label className="block">
            <span className={fieldLabel}>Message</span>
            <textarea
              value={body}
              maxLength={MAX_BODY}
              rows={7}
              onChange={(e) => setBody(e.target.value)}
              className={input + " resize-y"}
            />
            <span className="mt-1 block text-right text-xs text-slate-500">
              {body.length}/{MAX_BODY}
            </span>
          </label>

          {hasPlaceholder ? (
            <p className="rounded-2xl bg-sunday-butter px-3 py-2 text-xs font-semibold text-amber-900">
              Replace the [square brackets] before sending.
            </p>
          ) : null}

          <p className="text-xs text-slate-600">
            Sent by VendorHub on your behalf. The buyer&apos;s email address isn&apos;t shared, a copy goes to your
            Messages thread, and every email includes an unsubscribe link. One email per buyer every 3 days.
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={send}
              disabled={pending || hasPlaceholder || tooLong || empty}
              className={btnPrimary}
            >
              {pending ? "Sending\u2026" : "Send email"}
            </button>
            <button type="button" onClick={() => setOpen(false)} className={btnSecondary}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
