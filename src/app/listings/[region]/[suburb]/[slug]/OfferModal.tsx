"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { submitOffer } from "@/lib/offers/client";
import type { PublicListing } from "@/types/marketplace-public";

export type OfferListing = Pick<
  PublicListing,
  "id" | "region" | "suburb" | "slug" | "headline" | "formatted_address" | "asking_price"
>;

type Step = "form" | "review";

// Today's date in the buyer's own time zone, as YYYY-MM-DD
function localToday(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function nzDateText(d: string): string {
  return new Date(d + "T00:00:00Z").toLocaleDateString("en-NZ", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export default function OfferModal({
  listing,
  onClose,
}: {
  listing: OfferListing;
  onClose: () => void;
}) {
  const [step, setStep] = useState<Step>("form");
  const [amount, setAmount] = useState("");
  const [finance, setFinance] = useState(false);
  const [building, setBuilding] = useState(false);
  const [lim, setLim] = useState(false);
  const [settlement, setSettlement] = useState("");
  const [expires, setExpires] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const asking = listing.asking_price ? Number(listing.asking_price) : null;
  const minPrice = asking ? Math.round(asking * 0.75) : null;

  // Esc closes the form (unless an offer is being sent)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  // Returns true when everything looks right, otherwise shows a message
  function validate(): boolean {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast.error("Enter a valid amount");
      return false;
    }
    if (minPrice && amt < minPrice) {
      toast.error(`Minimum offer is NZ$${minPrice.toLocaleString()} (75% of asking).`);
      return false;
    }
    if (settlement && settlement < localToday()) {
      toast.error("Choose a settlement date that hasn't passed.");
      return false;
    }
    if (expires && new Date(expires).getTime() <= Date.now()) {
      toast.error("Choose an expiry time in the future.");
      return false;
    }
    return true;
  }

  async function submit() {
    if (!validate()) {
      setStep("form");
      return;
    }
    const amt = Number(amount);
    setBusy(true);
    try {
      await submitOffer(listing.id, {
        amount: amt,
        finance_condition: finance,
        building_report_condition: building,
        lim_condition: lim,
        settlement_date: settlement || undefined,
        expires_at: expires || undefined,
        notes: notes.trim() || undefined,
      });
      toast.success("Offer submitted. You can follow it under Offers in your account.");
      onClose();
    } catch (e: any) {
      toast.error(e.message ?? "Submit failed");
    } finally {
      setBusy(false);
    }
  }

  const amt = Number(amount);
  const pct = asking && amt > 0 ? Math.round((amt / asking) * 100) : null;
  const conditionList = [
    finance ? "Subject to finance" : null,
    building ? "Subject to building report" : null,
    lim ? "Subject to LIM" : null,
  ].filter(Boolean) as string[];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={() => !busy && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="offer-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] bg-surface p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-xs font-bold tracking-widest text-sunday-purple">
          {step === "form" ? "MAKE AN OFFER" : "STEP 2 OF 2"}
        </p>
        <h2 id="offer-title" className="mt-2 text-2xl">
          {step === "form" ? listing.headline ?? listing.formatted_address : "Review your offer"}
        </h2>

        {step === "form" ? (
          <>
            {minPrice && (
              <p className="mt-2 rounded-xl bg-sunday-butter px-4 py-2 text-sm text-slate-800">
                Minimum offer: <strong>NZ${minPrice.toLocaleString()}</strong> (75% of asking).
              </p>
            )}
            <p className="mt-3 rounded-xl bg-blue-50 px-4 py-3 text-sm text-slate-700">
              Your offer starts a negotiation with the owner. Your lawyer prepares or checks the formal agreement if the
              owner accepts. Talk to a lawyer before you make an offer.
            </p>

            <details className="group mt-3 rounded-xl bg-slate-50 px-4 py-3 text-sm">
              <summary className="cursor-pointer list-none font-bold text-sunday-purple">
                <span className="inline-block transition-transform group-open:rotate-90">{"\u25B8"}</span> Tips before you
                offer
              </summary>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-slate-700">
                <li>Read the documents the owner has uploaded, such as the LIM and record of title.</li>
                <li>Think about a building inspection and check your finance with your bank.</li>
                <li>Conditions protect you. Only add the ones you need, because owners compare offers.</li>
                <li>Never pay a deposit to the owner directly. Your lawyer will explain where it goes.</li>
              </ul>
            </details>

            <div className="mt-6 space-y-5">
              <Field label="Offer amount (NZ$)">
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="1200000"
                  autoFocus
                />
              </Field>

              <fieldset className="space-y-2 text-sm">
                <legend className="mb-2 font-bold text-slate-900">Conditions</legend>
                <Check
                  label="Subject to finance"
                  hint="The sale depends on your bank approving your loan."
                  checked={finance}
                  onChange={setFinance}
                />
                <Check
                  label="Subject to building report"
                  hint="The sale depends on a building inspection you're happy with."
                  checked={building}
                  onChange={setBuilding}
                />
                <Check
                  label="Subject to LIM"
                  hint="The sale depends on the council's property report (the LIM) being satisfactory."
                  checked={lim}
                  onChange={setLim}
                />
              </fieldset>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Settlement date" hint="The day you pay the balance and get the keys.">
                  <Input type="date" value={settlement} onChange={(e) => setSettlement(e.target.value)} />
                </Field>
                <Field label="Offer expires" hint="If the owner hasn't replied by then, your offer lapses.">
                  <Input type="datetime-local" value={expires} onChange={(e) => setExpires(e.target.value)} />
                </Field>
              </div>

              <Field label="Notes to seller (optional)" hint="For example, chattels you'd like included.">
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
              </Field>
            </div>

            <div className="mt-8 flex justify-end gap-3">
              <Button variant="ghost" onClick={onClose} disabled={busy}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (validate()) setStep("review");
                }}
              >
                Review offer
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-1 text-sm text-slate-600">{listing.headline ?? listing.formatted_address}</p>
            <dl className="mt-5 space-y-3 rounded-2xl bg-slate-50 p-5 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600">Offer</dt>
                <dd className="text-right text-lg font-extrabold text-slate-900">NZ${amt.toLocaleString()}</dd>
              </div>
              {pct != null ? (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-600">Compared with asking</dt>
                  <dd className="text-right font-semibold text-slate-900">{pct}% of NZ${asking!.toLocaleString()}</dd>
                </div>
              ) : null}
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600">Conditions</dt>
                <dd className="text-right font-semibold text-slate-900">
                  {conditionList.length > 0 ? conditionList.join(", ") : "Unconditional"}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600">Settlement</dt>
                <dd className="text-right font-semibold text-slate-900">{settlement ? nzDateText(settlement) : "Not set"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-600">Offer expires</dt>
                <dd className="text-right font-semibold text-slate-900">
                  {expires
                    ? new Date(expires).toLocaleString("en-NZ", { dateStyle: "medium", timeStyle: "short" })
                    : "Not set"}
                </dd>
              </div>
              {notes.trim() ? (
                <div className="border-t border-slate-200 pt-3">
                  <dt className="text-slate-600">Notes</dt>
                  <dd className="mt-1 whitespace-pre-wrap text-slate-900">{notes.trim()}</dd>
                </div>
              ) : null}
            </dl>
            <p className="mt-4 text-sm text-slate-600">
              After you send it, the owner can accept, counter or decline. You can withdraw it while you&apos;re waiting
              for a reply.
            </p>
            <div className="mt-8 flex justify-end gap-3">
              <Button variant="ghost" onClick={() => setStep("form")} disabled={busy}>
                Back
              </Button>
              <Button onClick={submit} loading={busy}>
                Submit offer
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-bold text-slate-900">{label}</span>
      {children}
      {hint ? <span className="mt-1.5 block text-xs text-slate-500">{hint}</span> : null}
    </label>
  );
}

function Check({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      className={
        "flex cursor-pointer items-start gap-3 rounded-xl border px-4 py-3 transition " +
        (checked ? "border-sunday-purple bg-blue-50" : "border-slate-200 bg-surface hover:border-slate-300")
      }
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-4 w-4 shrink-0 accent-sunday-purple"
      />
      <span>
        <span className="block text-sm font-semibold">{label}</span>
        {hint ? <span className="mt-0.5 block text-xs font-normal text-slate-600">{hint}</span> : null}
      </span>
    </label>
  );
}
