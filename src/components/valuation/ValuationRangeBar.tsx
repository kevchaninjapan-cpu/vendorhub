"use client";

import React, { useState } from "react";

interface ValuationRangeBarProps {
  rangeLow: number;
  rangeHigh: number;
  midpoint: number;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  baseline?: number;
  suburbMedian?: number;
  suburbName?: string;
  compsCount?: number;
}

function formatNzd(value: number): string {
  if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `$${(value / 1_000).toFixed(0)}K`;
  return `$${value.toLocaleString("en-NZ")}`;
}

function positionWithin(value: number, low: number, high: number): number {
  if (high === low) return 50;
  const pct = ((value - low) / (high - low)) * 100;
  return Math.max(0, Math.min(100, pct));
}

function signedPct(value: number): string {
  return `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
}

export default function ValuationRangeBar({
  rangeLow,
  rangeHigh,
  midpoint,
  confidence,
  baseline,
  suburbMedian,
  suburbName,
  compsCount,
}: ValuationRangeBarProps) {
  const [tooltipOpen, setTooltipOpen] = useState(false);

  const safeMid = midpoint > 0 ? midpoint : 1;
  const downsidePct = Math.round(((midpoint - rangeLow) / safeMid) * 100);
  const upsidePct = Math.round(((rangeHigh - midpoint) / safeMid) * 100);
  const isSymmetric = Math.abs(downsidePct - upsidePct) <= 1;
  const avgPct = Math.round((downsidePct + upsidePct) / 2);
  const totalSpreadPct = downsidePct + upsidePct;

  const midpointPos = positionWithin(midpoint, rangeLow, rangeHigh);
  const baselinePos = baseline != null ? positionWithin(baseline, rangeLow, rangeHigh) : null;

  // Only show the area median if it's meaningfully different from the estimate (>2%)
  const suburbMeaningful =
    suburbMedian != null && midpoint > 0 && Math.abs((suburbMedian - midpoint) / midpoint) > 0.02;
  const suburbPos = suburbMeaningful ? positionWithin(suburbMedian!, rangeLow, rangeHigh) : null;

  const baselineOutOfRange = baseline != null && (baseline < rangeLow || baseline > rangeHigh);
  const suburbOutOfRange = suburbMedian != null && (suburbMedian < rangeLow || suburbMedian > rangeHigh);

  const vsSuburb = suburbMedian && midpoint ? ((midpoint - suburbMedian) / suburbMedian) * 100 : null;
  const vsBaseline = baseline && midpoint ? ((midpoint - baseline) / baseline) * 100 : null;
  const areaLabel = suburbName ? `${suburbName} median` : "Area median";

  const tooltipText = (() => {
    const parts: string[] = [];
    parts.push(
      compsCount && compsCount > 0
        ? `The range is based on the middle half of ${compsCount} similar properties in this area.`
        : "The range is based on similar properties in this area.",
    );
    // The range can stretch further either way, so say which, rather than assuming "up".
    if (isSymmetric) {
      parts.push(`It stretches about ${avgPct}% either side of the midpoint, so the value could be higher or lower.`);
    } else {
      const further = upsidePct > downsidePct ? "above" : "below";
      parts.push(
        `It stretches further ${further} the midpoint (\u2212${downsidePct}% below, +${upsidePct}% above), but the value could still be higher or lower.`,
      );
    }
    if (totalSpreadPct <= 12) {
      parts.push("A narrow range means similar properties closely agree.");
    } else if (totalSpreadPct >= 30) {
      parts.push("A wide range means values vary a lot nearby, so use it with care.");
    }
    return parts.join(" ");
  })();

  return (
    <div className="w-full" data-confidence={confidence}>
      {/* Headline: lead with the range */}
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-sunday-purple">Estimated value range</p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-foreground tabular-nums sm:text-4xl">
          {formatNzd(rangeLow)} {"\u2013"} {formatNzd(rangeHigh)}
        </p>
        <div className="relative mt-2 inline-flex items-center gap-1.5">
          <p className="text-sm text-muted">
            Midpoint {formatNzd(midpoint)}
            {" \u00B7 "}
            {isSymmetric ? <>{"\u00B1"}{avgPct}%</> : <>{"\u2212"}{downsidePct}% / +{upsidePct}%</>}
          </p>
          <button
            type="button"
            onMouseEnter={() => setTooltipOpen(true)}
            onMouseLeave={() => setTooltipOpen(false)}
            onClick={() => setTooltipOpen((v) => !v)}
            aria-label="How is this range worked out?"
            aria-expanded={tooltipOpen}
            className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-300 text-[10px] font-bold text-slate-500 transition hover:border-sunday-purple hover:text-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15"
          >
            i
          </button>
          {tooltipOpen && (
            <div
              role="tooltip"
              className="absolute left-1/2 top-full z-50 mt-2 w-64 -translate-x-1/2 rounded-2xl bg-surface p-3 text-left text-xs leading-relaxed text-slate-700 shadow-2xl ring-1 ring-slate-200"
            >
              {tooltipText}
            </div>
          )}
        </div>
      </div>

      {/* Bar */}
      <div className="relative mt-10 h-3 w-full rounded-full bg-slate-100">
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-sunday-purple/40 to-sunday-purple" />

        {suburbPos !== null && (
          <div className="absolute -top-6 z-10" style={{ left: `${suburbPos}%`, transform: "translateX(-50%)" }}>
            <div className="flex flex-col items-center">
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white ${
                  suburbOutOfRange ? "bg-slate-400" : "bg-slate-700"
                }`}
              >
                Area
              </span>
              <div className={`h-4 w-0.5 ${suburbOutOfRange ? "bg-slate-400" : "bg-slate-700"}`} />
            </div>
          </div>
        )}

        {baselinePos !== null && (
          <div className="absolute top-3 z-10" style={{ left: `${baselinePos}%`, transform: "translateX(-50%)" }}>
            <div className="flex flex-col items-center">
              <div className={`h-4 w-0.5 ${baselineOutOfRange ? "bg-slate-300" : "bg-slate-500"}`} />
              <span
                className={`mt-0.5 rounded-full px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white ${
                  baselineOutOfRange ? "bg-slate-300" : "bg-slate-500"
                }`}
              >
                Council
              </span>
            </div>
          </div>
        )}

        <div
          className="absolute top-1/2 z-20 h-5 w-5 rounded-full bg-sunday-purple shadow-md ring-4 ring-sunday-purple/20"
          style={{ left: `${midpointPos}%`, transform: "translate(-50%, -50%)" }}
          title={`Midpoint: ${formatNzd(midpoint)}`}
        />
      </div>

      <div className="mt-10 flex justify-between text-xs">
        <div>
          <p className="font-semibold text-muted">Low</p>
          <p className="font-bold text-foreground tabular-nums">{formatNzd(rangeLow)}</p>
        </div>
        <div className="text-right">
          <p className="font-semibold text-muted">High</p>
          <p className="font-bold text-foreground tabular-nums">{formatNzd(rangeHigh)}</p>
        </div>
      </div>

      {(vsSuburb != null || vsBaseline != null) && (
        <div className="mt-4 grid grid-cols-1 gap-3 rounded-2xl bg-slate-50 px-4 py-3 sm:grid-cols-2">
          {vsSuburb != null && suburbMedian != null && (
            <div>
              <p className="text-xs text-muted">Compared with {areaLabel.toLowerCase().startsWith("area") ? "the area median" : areaLabel}</p>
              <p className="text-sm font-semibold text-foreground tabular-nums">
                {signedPct(vsSuburb)} ({formatNzd(suburbMedian)})
              </p>
            </div>
          )}
          {vsBaseline != null && baseline != null && (
            <div>
              <p className="text-xs text-muted">Compared with council rating value</p>
              <p className="text-sm font-semibold text-foreground tabular-nums">
                {signedPct(vsBaseline)} ({formatNzd(baseline)})
              </p>
            </div>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-center gap-3 text-xs text-muted">
        <div className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sunday-purple" />
          <span>Midpoint</span>
        </div>
        {baseline != null && (
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-slate-500" />
            <span>Council rating value</span>
          </div>
        )}
        {suburbPos !== null && (
          <div className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-slate-700" />
            <span>{areaLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}
