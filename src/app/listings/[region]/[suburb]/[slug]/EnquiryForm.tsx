"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function EnquiryForm({ listingId }: { listingId: string }) {
  const pathname = usePathname();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setNeedsSignIn(false);
    try {
      const r = await fetch("/api/marketplace/enquiries", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ listingId, message }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 401) {
        setNeedsSignIn(true);
        throw new Error(j.error ?? "Please sign in to send a message.");
      }
      if (!r.ok) throw new Error(j.error ?? "Could not send");
      setConversationId(j.conversationId ?? null);
      setMessage("");
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Could not send");
    } finally {
      setBusy(false);
    }
  }

  if (conversationId) {
    return (
      <div className="mt-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200/70">
        <p className="font-semibold">
          {"\u2713 Message sent. The seller will reply in your VendorHub messages."}
        </p>
        <Link
          href={`/account/messages/${conversationId}`}
          className="mt-2 inline-block font-bold underline underline-offset-2"
        >
          View the conversation
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-4 space-y-3 text-sm">
      <textarea
        required
        minLength={10}
        maxLength={2000}
        rows={4}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
        aria-label="Your message to the seller"
        placeholder={"Hi \u2014 I'm interested in this property. Could you share\u2026"}
        className="w-full resize-y rounded-xl border border-slate-200 bg-surface px-4 py-3 text-sm leading-relaxed text-foreground shadow-sm transition placeholder:text-slate-400 hover:border-slate-300 focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15"
      />
      {err && <p className="text-xs font-semibold text-red-600">{err}</p>}
      {needsSignIn && (
        <Link
          href={`/signin?redirect=${encodeURIComponent(pathname)}`}
          className="inline-block text-sm font-bold text-sunday-purple underline underline-offset-2"
        >
          Sign in
        </Link>
      )}
      <button
        disabled={busy}
        className="flex h-11 w-full items-center justify-center rounded-full bg-sunday-purple px-5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60"
      >
        {busy ? "Sending\u2026" : "Send enquiry"}
      </button>
      <p className="text-xs text-slate-500">
        Sign in required. You&apos;ll need to verify your identity before submitting an offer.
      </p>
    </form>
  );
}
