"use client";

import React from "react";
import Link from "next/link";
import ValuationRangeBar from "./ValuationRangeBar";
import { pillPrimary } from "@/components/account/styles";
import { AGENT_FEE_NOTE, agentFeeRange, formatFee } from "@/lib/valuation/agentFees";

interface ValuationData {
  subject?: {
    unit_of_property_id: string;
    address?: string;
  };
  baseline: {
    capital_value: number | null;
    land_value: number | null;
    improvements_value: number | null;
  };
  estimate: {
    point: number | null;
    low: number | null;
    high: number | null;
    method: string;
  };
  comparables?: {
    count: number;
    p25: number | null;
    p50: number | null;
    p75: number | null;
  };
  confidence: {
    level: string;
    score: number;
    reasons: string[];
  };
  suburb_median?: number | null;
  suburb_name?: string | null;
}

interface ValuationResultCardProps {
  matchedAddress: string;
  valuation: ValuationData;
  dvrRecordId?: string;
}

type Level = "HIGH" | "MEDIUM" | "LOW";

const ESTIMATE_DISCLAIMER =
  "This is an automated estimate based on property records and recent nearby sales. It's not a registered valuation or appraisal, and shouldn't be used for lending, insurance or legal decisions. For a formal valuation, talk to a registered valuer.";

/** Short version shown right beside the result, so nobody has to scroll to find it. */
const ESTIMATE_NOTE_SHORT =
  "Automated estimate only, not a registered valuation. Your home could be worth more or less than this range.";

const CONFIDENCE_STYLE: Record<Level, { label: string; pill: string }> = {
  HIGH: { label: "High confidence", pill: "bg-sunday-mint text-emerald-800" },
  MEDIUM: { label: "Medium confidence", pill: "bg-sunday-peach-soft text-slate-800" },
  LOW: { label: "Low confidence", pill: "bg-slate-100 text-slate-700" },
};

function toLevel(level: string | null | undefined): Level {
  const key = (level ?? "").toUpperCase();
  return key === "HIGH" || key === "LOW" ? key : "MEDIUM";
}

// Confidence describes how closely nearby data agrees. It doesn't promise the value
// sits in the range, and the range can stretch above or below the midpoint.
function confidenceLine(level: Level, count: number): string {
  const similar = count === 1 ? "1 similar property" : `${count} similar properties`;
  if (level === "HIGH") {
    return count > 0
      ? `Based on ${similar} nearby, with values that closely agree.`
      : "Based on nearby property data that closely agrees.";
  }
  if (level === "MEDIUM") {
    return count > 0
      ? `Based on ${similar} nearby, with some variation in value.`
      : "Based on nearby property data, with some variation in value.";
  }
  return count > 0
    ? `Only ${similar} nearby to compare with, so treat this as a rough guide.`
    : "There's limited nearby data, so treat this as a rough guide.";
}

function formatNzd(value: number | null | undefined): string {
  if (value == null) return "\u2014";
  return `$${value.toLocaleString("en-NZ")}`;
}

function cleanAddress(addr: string | undefined | null): string {
  if (!addr) return "";
  return addr.replace(/\r|\n/g, ", ").replace(/,\s*,/g, ",").trim();
}

function sourceLabel(method: string): string {
  if (method.startsWith("auckland")) return "Auckland Council rating valuations";
  return "LINZ District Valuation Roll";
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted">{label}</p>
      <p className="text-sm font-semibold text-foreground tabular-nums">{value}</p>
    </div>
  );
}

export default function ValuationResultCard({ matchedAddress, valuation, dvrRecordId }: ValuationResultCardProps) {
  const { confidence, baseline, estimate, comparables, suburb_median, suburb_name } = valuation;
  const level = toLevel(confidence?.level);
  const style = CONFIDENCE_STYLE[level];
  const compsCount = comparables?.count ?? 0;
  const hasEstimate = estimate?.point != null && estimate?.low != null && estimate?.high != null;

  // Lowest common fee structure, so the figure is never overstated
  const fees = hasEstimate ? agentFeeRange(estimate.point!) : null;
  const feeText = fees && fees.low > 0 ? formatFee(fees.low) : null;
  const reasons = confidence?.reasons ?? [];

  return (
    <section
      aria-label="Your valuation result"
      className="w-full overflow-hidden rounded-[24px] bg-surface shadow-sm ring-1 ring-slate-200 animate-vh-slide-in"
    >
      {/* Header */}
      <div className="border-b border-slate-200/70 px-5 py-4">
        <p className="text-xs font-bold uppercase tracking-widest text-sunday-purple">Free estimate</p>
        <h3 className="mt-1 text-base font-bold text-foreground">{cleanAddress(matchedAddress)}</h3>
      </div>

      <div className="space-y-6 px-5 py-6">
        {hasEstimate ? (
          <>
            <ValuationRangeBar
              rangeLow={estimate.low!}
              rangeHigh={estimate.high!}
              midpoint={estimate.point!}
              confidence={level}
              baseline={baseline.capital_value ?? undefined}
              suburbMedian={suburb_median ?? undefined}
              suburbName={suburb_name ?? undefined}
              compsCount={comparables?.count ?? undefined}
            />

            {/* Estimate disclaimer, right next to the result */}
            <p role="note" className="rounded-2xl bg-sunday-butter px-4 py-3 text-center text-xs font-semibold text-slate-800">
              {ESTIMATE_NOTE_SHORT}
            </p>

            {/* Confidence */}
            <div className="flex flex-col items-center gap-2 text-center sm:flex-row sm:text-left">
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${style.pill}`}>{style.label}</span>
              <p className="text-sm text-muted">{confidenceLine(level, compsCount)}</p>
            </div>

            {/* Agent fees and the main action */}
            {feeText && (
              <div className="rounded-[20px] bg-sunday-peach-soft p-5">
                <p className="text-xs font-bold uppercase tracking-widest text-slate-700">If you sell with an agent</p>
                <p className="mt-2 text-sm text-slate-700">Typical agent fees on a home like this:</p>
                <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                  <span className="text-base font-semibold text-slate-700">from </span>
                  {feeText}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Including GST, based on the midpoint estimate and the lowest common fee structure. Many agencies
                  charge more.
                </p>
                <p className="mt-4 text-sm font-semibold text-slate-900">
                  With VendorHub, you pay a fixed pack price instead of commission.
                </p>
                <Link
                  href="/pricing#packs"
                  className={pillPrimary + " mt-4 inline-flex h-12 w-full items-center justify-center px-7 sm:w-auto"}
                >
                  Start my sale
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="rounded-2xl bg-slate-50 px-4 py-6 text-center">
            <p className="text-sm font-semibold text-foreground">We couldn&apos;t estimate this property.</p>
            <p className="mt-1 text-sm text-muted">There isn&apos;t enough data for this address yet.</p>
          </div>
        )}

        {/* Property details */}
        <details className="group rounded-2xl bg-slate-50 px-4 py-3">
          <summary className="cursor-pointer list-none text-sm font-bold text-sunday-purple">
            <span className="inline-block transition-transform group-open:rotate-90">{"\u25B8"}</span> Property details
          </summary>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Detail label="Council rating value" value={formatNzd(baseline.capital_value)} />
            <Detail label="Land value" value={formatNzd(baseline.land_value)} />
            <Detail label="Improvements value" value={formatNzd(baseline.improvements_value)} />
          </div>
          {comparables && comparables.count > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-3 border-t border-slate-200/70 pt-3 sm:grid-cols-4">
              <Detail label="Similar properties" value={String(comparables.count)} />
              <Detail label="Lower quarter" value={formatNzd(comparables.p25)} />
              <Detail label="Median" value={formatNzd(comparables.p50)} />
              <Detail label="Upper quarter" value={formatNzd(comparables.p75)} />
            </div>
          )}
          {dvrRecordId && <p className="mt-3 text-xs text-muted">Reference {dvrRecordId}</p>}
        </details>

        {/* Why this confidence level */}
        {reasons.length > 0 && (
          <details className="group rounded-2xl bg-slate-50 px-4 py-3">
            <summary className="cursor-pointer list-none text-sm font-bold text-sunday-purple">
              <span className="inline-block transition-transform group-open:rotate-90">{"\u25B8"}</span> Why this
              confidence level
            </summary>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">
              {reasons.map((r, i) => (
                <li key={i}>{r}</li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {/* Disclaimers */}
      <div className="space-y-2 border-t border-slate-200/70 px-5 py-4 text-xs leading-relaxed text-muted">
        <p>{ESTIMATE_DISCLAIMER}</p>
        {feeText && <p>{AGENT_FEE_NOTE}</p>}
        <p>Source: {sourceLabel(estimate?.method ?? "")}</p>
      </div>
    </section>
  );
}
