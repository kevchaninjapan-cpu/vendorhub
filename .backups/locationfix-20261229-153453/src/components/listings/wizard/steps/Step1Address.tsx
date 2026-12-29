"use client";

import { useEffect, useState } from "react";
import type { ListingDraft } from "@/types/marketplace";
import { field, label, notice, pillOutline, pillPrimary } from "@/components/account/styles";

type Props = {
  draft: ListingDraft;
  busy: boolean;
  onNext: (v: Partial<ListingDraft>) => void;
};

type ResolveResponse = {
  address: string;
  unit_of_property_id?: string | null;
  akl_key?: string | null;
  match_type?: string | null;
  lat?: number | null;
  lng?: number | null;
  suburb?: string | null;
  region?: string | null;
  postcode?: string | null;
  street_address?: string | null;
};

type ResolvedAddress = {
  formatted_address: string;
  street_address?: string;
  suburb?: string;
  region?: string;
  postcode?: string;
  lat?: number;
  lng?: number;
  dvr_record_id?: string;
  auckland_rate_assessment_id?: string;
};

function parseAddress(input: string) {
  const parts = input.split(",").map((p) => p.trim()).filter(Boolean);
  return {
    street: parts[0] ?? input.trim(),
    suburb: parts[1],
    region: parts[2] ?? "Auckland",
  };
}

export function Step1Address({ draft, busy, onNext }: Props) {
  const [q, setQ] = useState(draft.formatted_address ?? "");
  const [resolved, setResolved] = useState<ResolvedAddress | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editable overrides so users can fill in what the resolver missed
  const [suburbOverride, setSuburbOverride] = useState("");
  const [regionOverride, setRegionOverride] = useState("Auckland");

  useEffect(() => {
    if (draft.formatted_address) {
      setResolved({
        formatted_address: draft.formatted_address,
        street_address: draft.street_address ?? undefined,
        suburb: draft.suburb ?? undefined,
        region: draft.region ?? "Auckland",
        postcode: draft.postcode ?? undefined,
        lat: draft.lat ?? undefined,
        lng: draft.lng ?? undefined,
        dvr_record_id: draft.dvr_record_id ?? undefined,
        auckland_rate_assessment_id: draft.auckland_rate_assessment_id ?? undefined,
      });
      setSuburbOverride(draft.suburb ?? "");
      setRegionOverride(draft.region ?? "Auckland");
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  async function lookup() {
    setError(null);
    setResolved(null);
    const value = q.trim();
    if (value.length < 4) {
      setError("Please enter a full street address.");
      return;
    }
    setLoading(true);
    try {
      const r = await fetch(`/api/valuation/resolve-address?address=${encodeURIComponent(value)}`, {
        cache: "no-store",
      });
      const json = (await r.json()) as ResolveResponse | { error?: string };

      if (!r.ok) {
        setError((json as { error?: string }).error ?? `Lookup failed (${r.status}). Try a different format.`);
        return;
      }

      const data = json as ResolveResponse;
      const parsed = parseAddress(data.address ?? value);

      const next: ResolvedAddress = {
        formatted_address: data.address ?? value,
        street_address: data.street_address ?? parsed.street,
        suburb: data.suburb ?? parsed.suburb,
        region: data.region ?? parsed.region ?? "Auckland",
        postcode: data.postcode ?? undefined,
        lat: typeof data.lat === "number" ? data.lat : undefined,
        lng: typeof data.lng === "number" ? data.lng : undefined,
        dvr_record_id: data.unit_of_property_id ?? undefined,
        auckland_rate_assessment_id: data.akl_key ?? undefined,
      };

      setResolved(next);
      setSuburbOverride(next.suburb ?? "");
      setRegionOverride(next.region ?? "Auckland");
    } catch (e: any) {
      setError(e?.message ?? "Lookup failed");
    } finally {
      setLoading(false);
    }
  }

  function proceed() {
    if (!resolved) return;
    const finalSuburb = suburbOverride.trim() || resolved.suburb;
    const finalRegion = regionOverride.trim() || resolved.region || "Auckland";

    if (!finalSuburb) {
      setError("Please enter the suburb before continuing.");
      return;
    }

    onNext({
      formatted_address: resolved.formatted_address,
      street_address: resolved.street_address,
      suburb: finalSuburb,
      region: finalRegion,
      postcode: resolved.postcode,
      lat: resolved.lat,
      lng: resolved.lng,
      dvr_record_id: resolved.dvr_record_id ?? null,
      auckland_rate_assessment_id: resolved.auckland_rate_assessment_id ?? null,
    });
  }

  const hasCoords = resolved?.lat != null && resolved?.lng != null;

  return (
    <section className="space-y-5 rounded-2xl bg-surface p-6 shadow-md sm:p-8">
      <header>
        <p className="text-xs font-bold tracking-widest text-sunday-purple">STEP 1 OF 5</p>
        <h2 className="mt-1 text-2xl">Address</h2>
        <p className="mt-2 text-sm text-slate-600">
          Enter the full property address (e.g. <em>1 Jopard Place, Ellerslie, Auckland</em>). We&apos;ll match it to
          council records to pre-fill details and your independent VendorHub estimate.
        </p>
      </header>

      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          className={field}
          aria-label="Property address"
          placeholder="1 Jopard Place, Ellerslie, Auckland"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              lookup();
            }
          }}
          autoFocus
        />
        <button
          type="button"
          onClick={lookup}
          disabled={loading || q.trim().length < 4}
          className={pillOutline + " shrink-0"}
        >
          {loading ? "Searching…" : "Search"}
        </button>
      </div>

      {error && <p className={notice.warning + " p-4"}>{error}</p>}

      {resolved && (
        <div className="space-y-4 rounded-2xl bg-blue-50 p-5">
          <div>
            <p className="flex items-center gap-2 font-bold text-slate-900">
              <span aria-hidden="true" className="text-sunday-purple">✓</span>
              {resolved.formatted_address}
            </p>
            {(resolved.dvr_record_id || resolved.auckland_rate_assessment_id) && (
              <p className="mt-1 text-xs text-slate-500">
                {resolved.dvr_record_id ? `DVR ref ${resolved.dvr_record_id}` : ""}
                {resolved.dvr_record_id && resolved.auckland_rate_assessment_id ? " · " : ""}
                {resolved.auckland_rate_assessment_id ? `AKL ref ${resolved.auckland_rate_assessment_id}` : ""}
              </p>
            )}
          </div>

          {/* Editable suburb + region (suburb is required to submit) */}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className={label}>Suburb *</span>
              <input
                className={field}
                placeholder="e.g. Ellerslie"
                value={suburbOverride}
                onChange={(e) => setSuburbOverride(e.target.value)}
              />
            </label>
            <label className="block">
              <span className={label}>Region</span>
              <input
                className={field}
                placeholder="Auckland"
                value={regionOverride}
                onChange={(e) => setRegionOverride(e.target.value)}
              />
            </label>
          </div>

          {!hasCoords && (
            <p className="rounded-xl bg-sunday-butter px-4 py-3 text-sm text-slate-800">
              ⚠ Council match found, but map coordinates aren&apos;t available. You can still continue. The listing
              won&apos;t appear on the map until we add them.
            </p>
          )}
        </div>
      )}

      <div className="flex justify-end border-t border-slate-200/70 pt-5">
        <button
          type="button"
          disabled={!resolved || busy || !suburbOverride.trim()}
          onClick={proceed}
          className={pillPrimary}
        >
          Continue →
        </button>
      </div>
    </section>
  );
}
