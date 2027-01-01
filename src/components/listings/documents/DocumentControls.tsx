"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { reviewDocument, setDocumentAccess, withdrawDocumentReview } from "@/lib/documents/pack-actions";
import { DOCUMENT_VISIBILITY_SHORT, type DocumentVisibility } from "@/lib/documents/schema";
import { needsSellerApproval } from "@/lib/documents/register";

export type ControlDoc = {
  id: string;
  kindLabel: string;
  fileName: string;
  label: string | null;
  visibility: DocumentVisibility;
  reviewed: boolean;
  revealsAddress: boolean | null;
  requireApproval: boolean;
  issuedOn: string | null;
};
export type Person = { id: string; name: string };

const btn = "rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-bold text-slate-700 hover:border-sunday-purple disabled:opacity-60";
const solid = "rounded-full bg-sunday-purple px-4 py-1.5 text-xs font-bold text-white disabled:opacity-60";

export default function DocumentControls({
  listingId,
  doc,
  addressMasked,
  granted,
  leads,
}: {
  listingId: string;
  doc: ControlDoc;
  addressMasked: boolean;
  granted: Person[];
  leads: Person[];
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permission, setPermission] = useState(false);
  const [personal, setPersonal] = useState(false);
  const [accurate, setAccurate] = useState(false);
  const [reveals, setReveals] = useState<"yes" | "no" | "">("");
  const [approval, setApproval] = useState(false);
  const [buyer, setBuyer] = useState("");

  async function act(fn: () => Promise<{ ok: boolean; error?: string }>) {
    setBusy(true);
    setError(null);
    const res = await fn();
    setBusy(false);
    if (!res.ok) return setError(res.error ?? "Something went wrong.");
    router.refresh();
  }

  const gated = needsSellerApproval({ requires_seller_approval: doc.requireApproval, reveals_address: doc.revealsAddress }, addressMasked);
  const available = leads.filter((l) => !granted.some((g) => g.id === l.id));

  return (
    <li className="space-y-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-inset ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold">{doc.kindLabel}</p>
          <p className="break-all text-xs text-slate-600">
            {doc.label || doc.fileName} · {DOCUMENT_VISIBILITY_SHORT[doc.visibility]}
            {doc.issuedOn ? ` · issued ${doc.issuedOn}` : ""}
          </p>
        </div>
        <span className={"rounded-full px-3 py-1 text-xs font-bold " + (doc.reviewed ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-900")}>
          {doc.reviewed ? "Privacy review done" : "Needs privacy review"}
        </span>
      </div>

      {!doc.reviewed ? (
        <div className="space-y-2 rounded-lg bg-slate-50 p-3 text-sm">
          <p className="font-semibold">Before buyers can see this document</p>
          <label className="flex gap-2"><input type="checkbox" checked={permission} onChange={(e) => setPermission(e.target.checked)} />I have permission to share this document with buyers.</label>
          <label className="flex gap-2"><input type="checkbox" checked={personal} onChange={(e) => setPersonal(e.target.checked)} />I have checked it and removed personal details buyers do not need (phone numbers, emails, dates of birth, bank details, tenant details, signatures).</label>
          <label className="flex gap-2"><input type="checkbox" checked={accurate} onChange={(e) => setAccurate(e.target.checked)} />My answer below about the street address is correct.</label>
          <fieldset className="pt-1">
            <legend className="font-semibold">Does this copy show the property&apos;s street address?</legend>
            <label className="mr-4"><input type="radio" name={`r-${doc.id}`} checked={reveals === "yes"} onChange={() => setReveals("yes")} /> Yes</label>
            <label><input type="radio" name={`r-${doc.id}`} checked={reveals === "no"} onChange={() => setReveals("no")} /> No (address removed)</label>
            {addressMasked && reveals === "yes" ? (
              <p className="mt-1 text-xs text-amber-900">Your listing hides its street address, so buyers will need your approval to download this copy.</p>
            ) : null}
          </fieldset>
          <label className="flex gap-2"><input type="checkbox" checked={approval} onChange={(e) => setApproval(e.target.checked)} />Buyers must ask for my approval before downloading.</label>
          <p className="text-xs text-slate-600">VendorHub does not check the contents of your documents. Redaction must remove the information from the file itself, not just cover it.</p>
          <button
            type="button"
            className={solid}
            disabled={busy || !permission || !personal || !accurate || reveals === ""}
            onClick={() => act(() => reviewDocument(listingId, doc.id, { permissionToShare: permission, personalInformationReviewed: personal, addressDisclosureAccurate: accurate, revealsAddress: reveals === "yes", requireApproval: approval }))}
          >
            {busy ? "Saving…" : "Complete privacy review"}
          </button>
        </div>
      ) : (
        <div className="space-y-2 text-sm">
          <p className="text-xs text-slate-700">
            Shows street address: {doc.revealsAddress ? "yes" : "no"}. Buyer approval required: {gated ? "yes" : "no"}.
          </p>
          {gated ? (
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="font-semibold">Buyers you have approved</p>
              {granted.length === 0 ? <p className="text-xs text-slate-600">No one yet.</p> : (
                <ul className="mt-1 space-y-1">
                  {granted.map((g) => (
                    <li key={g.id} className="flex items-center justify-between gap-2">
                      <span className="break-all">{g.name}</span>
                      <button type="button" className={btn} disabled={busy} onClick={() => act(() => setDocumentAccess(listingId, doc.id, g.id, false))}>Remove</button>
                    </li>
                  ))}
                </ul>
              )}
              {available.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-2">
                  <select value={buyer} onChange={(e) => setBuyer(e.target.value)} aria-label="Buyer to approve" className="rounded-lg border border-slate-300 bg-white p-1.5 text-sm">
                    <option value="">Choose a buyer who contacted you</option>
                    {available.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                  <button type="button" className={solid} disabled={busy || !buyer} onClick={() => act(async () => { const r = await setDocumentAccess(listingId, doc.id, buyer, true); setBuyer(""); return r; })}>Approve</button>
                </div>
              ) : <p className="mt-1 text-xs text-slate-600">Only registered buyers who have messaged, booked a viewing or made an offer can be approved.</p>}
            </div>
          ) : null}
          <button type="button" className={btn} disabled={busy} onClick={() => act(() => withdrawDocumentReview(listingId, doc.id))}>Withdraw review</button>
        </div>
      )}
      {error ? <p role="alert" className="text-xs font-semibold text-red-700">{error}</p> : null}
    </li>
  );
}
