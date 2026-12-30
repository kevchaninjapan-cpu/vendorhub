"use client";
// "Get alerts for this search" button. Saves the current filters as a daily
// email alert. Signed-out visitors are sent to sign in and come straight back.

import Link from "next/link";
import { useState } from "react";
import { describeFilters, sanitizeFilters } from "@/lib/alerts/filters";
import type { SearchFilters } from "@/lib/marketplace/url";

type State = "idle" | "saving" | "saved" | "exists" | "error";

const styles = {
  primary:
    "inline-flex h-11 items-center justify-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:translate-y-0 disabled:opacity-60",
  outline:
    "inline-flex h-10 items-center justify-center rounded-full border border-slate-200 bg-white px-4 text-sm font-bold text-slate-900 shadow-sm transition hover:border-sunday-purple hover:text-sunday-purple disabled:opacity-60",
};

export default function SaveSearchButton({
  filters,
  variant = "outline",
}: {
  filters: SearchFilters;
  variant?: "primary" | "outline";
}) {
  const [state, setState] = useState<State>("idle");
  const [message, setMessage] = useState<string | null>(null);
  const clean = sanitizeFilters(filters);
  const summary = describeFilters(clean);

  async function save() {
    setState("saving");
    setMessage(null);
    try {
      const r = await fetch("/api/marketplace/saved-searches", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ filters: clean }),
      });
      if (r.status === 401) {
        window.location.href = "/signin?redirect=" + encodeURIComponent(window.location.pathname + window.location.search);
        return;
      }
      const j = (await r.json().catch(() => ({}))) as { error?: string; existing?: boolean };
      if (!r.ok) {
        setState("error");
        setMessage(j.error ?? "We couldn't save your alert. Please try again.");
        return;
      }
      setState(j.existing ? "exists" : "saved");
    } catch {
      setState("error");
      setMessage("We couldn't save your alert. Please try again.");
    }
  }

  if (state === "saved" || state === "exists") {
    return (
      <div role="status" className="rounded-2xl bg-sunday-mint px-4 py-3 text-sm text-emerald-900">
        <p className="font-bold">
          {state === "exists" ? "You already have this alert." : "Alert saved."}
        </p>
        <p className="mt-0.5">
          We&apos;ll email you at most once a day when a new home matches: <span className="font-semibold">{summary}</span>.{" "}
          <Link href="/account/alerts" className="font-bold underline underline-offset-2">
            Manage alerts
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="inline-flex flex-col items-center gap-2">
      <button type="button" onClick={save} disabled={state === "saving"} className={styles[variant]} title={summary}>
        <span aria-hidden="true" className="mr-2">
          {"\uD83D\uDD14"}
        </span>
        {state === "saving" ? "Saving\u2026" : "Get alerts for this search"}
      </button>
      <p role="alert" className="text-xs font-semibold text-rose-700">
        {state === "error" ? message : ""}
      </p>
    </div>
  );
}
