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

  const label = "text-xs font-semibold uppercase tracking-wide text-slate-500";

  return (
    <div>
      <p className={label}>Email this buyer</p>

      {!status && !loadError ? <p className="mt-1 text-sm text-slate-500">Checking&hellip;</p> : null}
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
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
        >
          Write an email
        </button>
      ) : null}

      {status && status.allowed && open ? (
        <div className="mt-2 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Type</span>
            <select
              value={template}
              onChange={(e) => pick(e.target.value as EmailTemplate)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
            >
              {EMAIL_TEMPLATES.map((t) => (
                <option key={t} value={t}>
                  {TEMPLATE_LABELS[t]}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Subject</span>
            <input
              value={subject}
              maxLength={MAX_SUBJECT}
              onChange={(e) => setSubject(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
            />
          </label>
          <label className="block text-sm">
            <span className="font-medium text-slate-700">Message</span>
            <textarea
              value={body}
              maxLength={MAX_BODY}
              rows={7}
              onChange={(e) => setBody(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
            />
            <span className="block text-right text-xs text-slate-400">
              {body.length}/{MAX_BODY}
            </span>
          </label>
          {hasPlaceholder ? (
            <p className="text-xs text-amber-700">Replace the [square brackets] before sending.</p>
          ) : null}
          <p className="text-xs text-slate-500">
            Sent by VendorHub on your behalf. The buyer&apos;s email address isn&apos;t shared, a copy goes to your
            Messages thread, and every email includes an unsubscribe link. One email per buyer every 3 days.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={send}
              disabled={pending || hasPlaceholder || tooLong || empty}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40"
            >
              {pending ? "Sending\u2026" : "Send email"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}