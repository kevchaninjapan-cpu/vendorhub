"use client";

// src/components/sales/SaleButtons.tsx

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { confirmUnconditional, markSoldOutside, saleFellThrough } from "@/lib/sales/actions";
import { pillOutline, pillPrimary } from "@/components/account/styles";

export type AcceptedOffer = { id: string; amount: number; conditions: string[] };

const CONDITION_LABEL: Record<string, string> = {
  finance: "finance",
  building_report: "building report",
  lim: "LIM",
};

const money = (n: number) => "$" + Math.round(n).toLocaleString("en-NZ");

export default function SaleButtons({ listingId, offer }: { listingId: string; offer: AcceptedOffer | null }) {
  const router = useRouter();
  const ids = useId();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<"fell" | "outside" | null>(null);
  const [reason, setReason] = useState("");
  const [price, setPrice] = useState("");

  function run(action: () => Promise<{ ok: boolean; error?: string }>) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) setError(result.error ?? "Something went wrong. Please try again.");
      else {
        setOpen(null);
        router.refresh();
      }
    });
  }

  const conditions = offer?.conditions.map((c) => CONDITION_LABEL[c] ?? c) ?? [];

  return (
    <div className="mt-4 rounded-2xl bg-slate-50 p-4 text-sm text-slate-700">
      {offer ? (
        <>
          <p>
            <strong>Accepted offer: {money(offer.amount)}</strong>
            {" - "}
            {conditions.length > 0 ? `conditional on ${conditions.join(", ")}` : "no conditions"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Confirm once every condition is met. This updates VendorHub only - your lawyer handles the legal agreement.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              className={pillPrimary}
              disabled={pending}
              onClick={() => {
                if (window.confirm("Confirm the sale is unconditional? Your listing will show as sold, other offers will close, and your monthly fee will stop.")) {
                  run(() => confirmUnconditional(offer.id));
                }
              }}
            >
              Confirm unconditional (sold)
            </button>
            <button type="button" className={pillOutline} disabled={pending} onClick={() => setOpen(open === "fell" ? null : "fell")}>
              Sale fell through
            </button>
          </div>
          {open === "fell" && (
            <div className="mt-3 space-y-2">
              <label htmlFor={ids + "-reason"} className="block text-xs font-bold text-slate-700">
                Reason (optional - shared with the buyer)
              </label>
              <input
                id={ids + "-reason"}
                value={reason}
                maxLength={500}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
              <button type="button" className={pillOutline} disabled={pending} onClick={() => run(() => saleFellThrough(offer.id, reason))}>
                Put my listing back on the market
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          <button type="button" className={pillOutline} disabled={pending} onClick={() => setOpen(open === "outside" ? null : "outside")}>
            Sold outside VendorHub?
          </button>
          {open === "outside" && (
            <div className="mt-3 space-y-2">
              <label htmlFor={ids + "-price"} className="block text-xs font-bold text-slate-700">
                Sale price (optional - kept private)
              </label>
              <input
                id={ids + "-price"}
                inputMode="numeric"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="e.g. 1,150,000"
                className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3 py-2"
              />
              <button
                type="button"
                className={pillPrimary}
                disabled={pending}
                onClick={() => {
                  const cleaned = price.replace(/[^0-9.]/g, "");
                  const value = cleaned === "" ? null : Number(cleaned);
                  if (value !== null && (!Number.isFinite(value) || value <= 0)) {
                    setError("Please enter a valid sale price, or leave it blank.");
                    return;
                  }
                  if (window.confirm("Mark this listing as sold? It will leave search, open offers will close, and your monthly fee will stop.")) {
                    run(() => markSoldOutside(listingId, value));
                  }
                }}
              >
                Mark as sold
              </button>
            </div>
          )}
        </>
      )}
      {error && (
        <p role="alert" className="mt-2 font-semibold text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}