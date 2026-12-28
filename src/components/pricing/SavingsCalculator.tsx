"use client";

// src/components/pricing/SavingsCalculator.tsx
// "Keep more of your sale price" section: compare typical agent fees with each pack.
// Agent fees use the LOWEST of the common NZ fee structures in lib/valuation/agentFees,
// so the saving shown is a "save at least" figure and never overstated.

import Link from "next/link";
import { useState } from "react";
import { PACKS, nzd, packTotal } from "./packs";
import { agentFeeBreakdown, describeStructure, ratePct } from "@/lib/valuation/agentFees";

const MIN_PRICE = 500_000;
const MAX_PRICE = 4_000_000;
const STEP = 25_000;

const tiny = "text-xs font-bold tracking-widest";

export default function SavingsCalculator() {
  const [price, setPrice] = useState(1_200_000);
  const [months, setMonths] = useState(2);

  const working = agentFeeBreakdown(price);
  const fee = working.total;
  const s = working.structure;

  const rows = PACKS.map((p) => {
    const total = packTotal(p, months);
    return { pack: p, total, keep: Math.max(0, fee - total) };
  });
  const pro = rows.find((r) => r.pack.featured) ?? rows[0];

  const max = Math.max(fee, ...rows.map((r) => r.total), 1);
  const width = (n: number) => Math.max(2, Math.round((n / max) * 100)) + "%";

  return (
    <section id="savings" className="mt-28 scroll-mt-24 rounded-[32px] bg-sunday-mint p-6 sm:p-10 lg:p-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
        {/* ---------- Controls ---------- */}
        <div>
          <p className={tiny + " text-emerald-800"}>SAVINGS</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">Keep more of your sale price</h2>
          <p className="mt-3 text-slate-700">
            Move the slider to compare typical agent fees with each VendorHub pack.
          </p>

          <div className="mt-8 space-y-7">
            <div>
              <div className="flex items-baseline justify-between gap-3">
                <label htmlFor="vh-price" className="text-sm font-bold text-slate-900">
                  Sale price
                </label>
                <span className="text-2xl font-extrabold text-slate-900">{nzd(price)}</span>
              </div>
              <input
                id="vh-price"
                type="range"
                min={MIN_PRICE}
                max={MAX_PRICE}
                step={STEP}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                aria-valuetext={nzd(price)}
                className="mt-3 h-2 w-full cursor-pointer accent-sunday-purple"
              />
              <div className="mt-1 flex justify-between text-xs font-semibold text-slate-500">
                <span>$500k</span>
                <span>$4m</span>
              </div>
            </div>

            <div>
              <label htmlFor="vh-months" className="text-sm font-bold text-slate-900">
                Months listed
              </label>
              <select
                id="vh-months"
                value={months}
                onChange={(e) => setMonths(Number(e.target.value))}
                className="mt-2 block h-11 rounded-full border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15"
              >
                {[1, 2, 3, 4, 5, 6].map((m) => (
                  <option key={m} value={m}>
                    {m} {m === 1 ? "month" : "months"}
                  </option>
                ))}
              </select>
              <p className="mt-1.5 text-xs text-slate-600">Used to add up each pack&apos;s monthly fee.</p>
            </div>
          </div>
        </div>

        {/* ---------- Results ---------- */}
        <div className="rounded-[28px] bg-white p-6 shadow-xl sm:p-8">
          <div aria-live="polite">
            <p className={tiny + " text-sunday-purple"}>WITH THE PRO PACK YOU KEEP AT LEAST</p>
            <p className="mt-1 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">{nzd(pro.keep)}</p>
            <p className="mt-1 text-sm text-slate-600">compared with typical agent fees on a {nzd(price)} sale.</p>
          </div>

          <ul className="mt-7 space-y-5">
            <li>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold text-slate-700">Typical agent fees (incl. GST)</span>
                <span className="font-extrabold text-slate-900">{nzd(fee)}</span>
              </div>
              <div className="mt-2 h-3 rounded-full bg-slate-100">
                <div className="h-3 rounded-full bg-sunday-peach transition-all duration-500" style={{ width: width(fee) }} />
              </div>
              <p className="mt-1 text-xs text-slate-500">{describeStructure(s)}</p>

              <details className="group mt-2 rounded-2xl bg-slate-50 px-4 py-3">
                <summary className="cursor-pointer list-none text-xs font-bold text-sunday-purple">
                  <span className="inline-block transition-transform group-open:rotate-90">{"\u25B8"}</span> How we
                  worked this out
                </summary>
                <dl className="mt-3 space-y-1.5 text-xs text-slate-700 tabular-nums">
                  <div className="flex justify-between gap-3">
                    <dt>
                      {ratePct(s.firstTierRate)} on the first {nzd(working.firstTierAmount)}
                    </dt>
                    <dd>{nzd(working.firstTierFee)}</dd>
                  </div>
                  {working.remainderAmount > 0 && (
                    <div className="flex justify-between gap-3">
                      <dt>
                        {ratePct(s.remainderRate)} on the remaining {nzd(working.remainderAmount)}
                      </dt>
                      <dd>{nzd(working.remainderFee)}</dd>
                    </div>
                  )}
                  {working.minimumApplied && (
                    <div className="flex justify-between gap-3">
                      <dt>Minimum fee applies</dt>
                      <dd>{nzd(working.commission)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-3 border-t border-slate-200 pt-1.5 font-semibold">
                    <dt>Commission</dt>
                    <dd>{nzd(working.commission)}</dd>
                  </div>
                  {working.adminFee > 0 && (
                    <div className="flex justify-between gap-3">
                      <dt>Admin fee</dt>
                      <dd>{nzd(working.adminFee)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-3">
                    <dt>GST (15%)</dt>
                    <dd>{nzd(working.gst)}</dd>
                  </div>
                  <div className="flex justify-between gap-3 border-t border-slate-200 pt-1.5 font-bold text-slate-900">
                    <dt>Typical agent fees</dt>
                    <dd>{nzd(fee)}</dd>
                  </div>
                </dl>
              </details>
            </li>

            {rows.map((r) => {
              const f = !!r.pack.featured;
              return (
                <li key={r.pack.id}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className={"font-semibold " + (f ? "text-sunday-purple" : "text-slate-700")}>
                      {r.pack.name} Pack
                    </span>
                    <span className="font-extrabold text-slate-900">{nzd(r.total)}</span>
                  </div>
                  <div className="mt-2 h-3 rounded-full bg-slate-100">
                    <div
                      className={"h-3 rounded-full transition-all duration-500 " + (f ? "bg-sunday-purple" : "bg-blue-200")}
                      style={{ width: width(r.total) }}
                    />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {nzd(r.pack.upfront)} + {months} {"\u00D7"} {nzd(r.pack.monthly)} {"\u00B7"}{" "}
                    <span className="font-bold text-emerald-700">you keep at least {nzd(r.keep)}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col items-start gap-5 border-t border-emerald-900/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-xs text-slate-600">
          Agent fees use the lowest commission structure commonly published or quoted by New Zealand agencies,
          including GST. Many agencies charge more, so your saving could be higher. Pack totals include the upfront fee
          plus the monthly fee for the months you choose, including GST.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/auth/sign-up?pack=pro"
            className="inline-flex h-11 items-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700"
          >
            Start selling now
          </Link>
          <a
            href="/pricing#packs"
            className="inline-flex h-11 items-center rounded-full border border-slate-200 bg-white px-6 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
          >
            Compare packs
          </a>
        </div>
      </div>
    </section>
  );
}
