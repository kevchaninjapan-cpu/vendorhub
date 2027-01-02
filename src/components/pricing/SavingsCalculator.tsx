"use client";

// src/components/pricing/SavingsCalculator.tsx
// "What agent commission can cost" section: an example of agent commission, next to each pack.
// The example uses the lower of two published New Zealand structures in lib/valuation/agentFees, before GST,
// so the "estimated fee savings" are on the conservative side. The higher example is shown beside it.
// The maths lives in ./savings so every page gives the same answer.
import Link from "next/link";
import { useId, useState } from "react";
import { nzd } from "./packs";
import { EXAMPLE_FEES_CHECKED, describeStructure, ratePct } from "@/lib/valuation/agentFees";
import {
  DEFAULT_MONTHS,
  DEFAULT_PRICE,
  MAX_MONTHS,
  MAX_SALE_PRICE,
  MIN_SALE_PRICE,
  estimateSavings,
  featuredPack,
  parsePrice,
} from "./savings";

const SLIDER_MIN = 500_000;
const SLIDER_MAX = 4_000_000;
const STEP = 25_000;

const tiny = "text-xs font-bold tracking-widest";
const MONTH_OPTIONS = Array.from({ length: MAX_MONTHS }, (_, i) => i + 1);

export default function SavingsCalculator() {
  const errorId = useId();
  const [price, setPrice] = useState(DEFAULT_PRICE);
  const [priceText, setPriceText] = useState(nzd(DEFAULT_PRICE));
  const [priceError, setPriceError] = useState(false);
  const [months, setMonths] = useState(DEFAULT_MONTHS);

  const est = estimateSavings(price, months);
  const working = est.working;
  const range = est.range;
  const fee = est.agentFee;
  const s = working.structure;
  const rows = est.packs;
  const featuredId = featuredPack().id;
  const pro = rows.find((r) => r.pack.id === featuredId) ?? rows[0];
  const max = Math.max(fee, ...rows.map((r) => r.total), 1);
  const width = (n: number) => Math.max(2, Math.round((n / max) * 100)) + "%";

  const sliderValue = Math.min(SLIDER_MAX, Math.max(SLIDER_MIN, price));

  function onType(text: string) {
    setPriceText(text);
    const parsed = parsePrice(text);
    if (parsed === null) {
      setPriceError(text.trim().length > 0);
      return;
    }
    setPriceError(false);
    setPrice(parsed);
  }

  function onBlur() {
    // Tidy the box: show the last good price, formatted
    setPriceText(nzd(price));
    setPriceError(false);
  }

  function onSlide(value: number) {
    setPrice(value);
    setPriceText(nzd(value));
    setPriceError(false);
  }

  return (
    <section id="savings" className="mt-28 scroll-mt-24 rounded-[32px] bg-sunday-mint p-6 sm:p-10 lg:p-12">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:items-center">
        {/* ---------- Controls ---------- */}
        <div>
          <p className={tiny + " text-emerald-800"}>SAVINGS</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">See what agent commission can cost</h2>
          <p className="mt-3 text-slate-700">
            Move the slider or type your own sale price to compare an example of agent commission with each VendorHub pack.
          </p>

          <div className="mt-8 space-y-7">
            <div>
              <label htmlFor="vh-price" className="text-sm font-bold text-slate-900">
                Sale price
              </label>
              <input
                id="vh-price"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={priceText}
                onChange={(e) => onType(e.target.value)}
                onBlur={onBlur}
                aria-invalid={priceError}
                aria-describedby={errorId}
                className={
                  "mt-2 block h-12 w-full rounded-full border bg-white px-5 text-xl font-extrabold text-slate-900 shadow-sm transition focus:outline-none focus:ring-4 " +
                  (priceError
                    ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-slate-200 hover:border-slate-300 focus:border-sunday-purple focus:ring-sunday-purple/15")
                }
              />
              <p
                id={errorId}
                role={priceError ? "alert" : undefined}
                className={"mt-1.5 text-xs " + (priceError ? "font-semibold text-rose-700" : "text-slate-600")}
              >
                {priceError
                  ? `Enter a price between ${nzd(MIN_SALE_PRICE)} and ${nzd(MAX_SALE_PRICE)}. The results below still show ${nzd(price)}.`
                  : `Type any price from ${nzd(MIN_SALE_PRICE)} to ${nzd(MAX_SALE_PRICE)}, or use the slider.`}
              </p>

              <input
                type="range"
                min={SLIDER_MIN}
                max={SLIDER_MAX}
                step={STEP}
                value={sliderValue}
                onChange={(e) => onSlide(Number(e.target.value))}
                aria-label="Sale price slider"
                aria-valuetext={nzd(price)}
                className="mt-4 h-2 w-full cursor-pointer accent-sunday-purple"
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
                {MONTH_OPTIONS.map((m) => (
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
            <p className={tiny + " text-sunday-purple"}>
              ESTIMATED FEE SAVINGS WITH THE {pro.pack.name.toUpperCase()} PACK
            </p>
            <p className="mt-1 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">{nzd(pro.saving)}</p>
            <p className="mt-1 text-sm text-slate-600">compared with an example of agent commission, before GST, on a {nzd(price)} sale.</p>
          </div>

          <ul className="mt-7 space-y-5">
            <li>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="font-semibold text-slate-700">Example agent commission (before GST)</span>
                <span className="font-extrabold text-slate-900">{nzd(fee)}</span>
              </div>
              <div className="mt-2 h-3 rounded-full bg-slate-100">
                <div className="h-3 rounded-full bg-sunday-peach transition-all duration-500" style={{ width: width(fee) }} />
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Example range before GST:{" "}
                <span className="font-bold">
                  {nzd(range.low)} to {nzd(range.high)}
                </span>
                . With 15% GST added: {nzd(range.lowInclGst)} to {nzd(range.highInclGst)}.
              </p>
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
                    <dt>With GST added</dt>
                    <dd>{nzd(fee)}</dd>
                  </div>
                </dl>
              </details>
            </li>

            {rows.map((r) => {
              const f = r.pack.id === featuredId;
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
                    <span className="font-bold text-emerald-700">estimated fee savings {nzd(r.saving)}</span>
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <div className="mt-10 flex flex-col items-start gap-5 border-t border-emerald-900/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl text-xs text-slate-600">
          Estimated fee savings compare an example of agent commission, before GST, with each pack&apos;s cost. The lower figure is the example
          given by Settled, the Real Estate Authority&apos;s consumer site, and the higher figure is another widely published structure. Settled does not say whether its example includes GST. Many agencies
          charge more and some charge less, and admin and marketing fees are usually extra. Pack totals are the upfront fee plus the monthly fee for the months you choose, including GST.
          Pack totals exclude optional services, other websites' fees, advertising and legal costs. This is an example, not a quote or a promise of what you will save. Checked {EXAMPLE_FEES_CHECKED}.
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
