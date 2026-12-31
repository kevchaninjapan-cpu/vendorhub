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

export default function OfferModal({
  listing,
  onClose,
}: {
  listing: OfferListing;
  onClose: () => void;
}) {
  const [amount, setAmount] = useState("");
  const [finance, setFinance] = useState(false);
  const [building, setBuilding] = useState(false);
  const [lim, setLim] = useState(false);
  const [settlement, setSettlement] = useState("");
  const [expires, setExpires] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const minPrice = listing.asking_price ? Math.round(listing.asking_price * 0.75) : null;

  // Esc closes the form (unless an offer is being sent)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function submit() {
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast.error("Enter a valid amount");
      return;
    }
    if (minPrice && amt < minPrice) {
      toast.error(`Minimum offer is NZ$${minPrice.toLocaleString()} (75% of asking).`);
      return;
    }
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
      toast.success("Offer submitted");
      onClose();
    } catch (e: any) {
      toast.error(e.message ?? "Submit failed");
    } finally {
      setBusy(false);
    }
  }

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
        <p className="text-xs font-bold tracking-widest text-sunday-purple">MAKE AN OFFER</p>
        <h2 id="offer-title" className="mt-2 text-2xl">
          {listing.headline ?? listing.formatted_address}
        </h2>
        {minPrice && (
          <p className="mt-2 rounded-xl bg-sunday-butter px-4 py-2 text-sm text-slate-800">
            Minimum offer: <strong>NZ${minPrice.toLocaleString()}</strong> (75% of asking).
          </p>
        )}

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
            <Check label="Subject to finance" checked={finance} onChange={setFinance} />
            <Check label="Subject to building report" checked={building} onChange={setBuilding} />
            <Check label="Subject to LIM" checked={lim} onChange={setLim} />
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Settlement date">
              <Input type="date" value={settlement} onChange={(e) => setSettlement(e.target.value)} />
            </Field>
            <Field label="Offer expires">
              <Input
                type="datetime-local"
                value={expires}
                onChange={(e) => setExpires(e.target.value)}
              />
            </Field>
          </div>

          <Field label="Notes to seller (optional)">
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} />
          </Field>
        </div>

        <div className="mt-8 flex justify-end gap-3">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} loading={busy}>
            Submit offer
          </Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1.5 block font-bold text-slate-900">{label}</span>
      {children}
    </label>
  );
}

function Check({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label
      className={
        "flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition " +
        (checked
          ? "border-sunday-purple bg-blue-50"
          : "border-slate-200 bg-surface hover:border-slate-300")
      }
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 accent-sunday-purple"
      />
      <span className="text-sm font-semibold">{label}</span>
    </label>
  );
}
