"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import Link from "next/link";
import ListingCard from "./ListingCard";
import SaveSearchButton from "@/components/alerts/SaveSearchButton";
import MapCanvas from "./MapCanvas";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/Spinner";
import { ListingCardSkeleton } from "@/components/ui/Skeleton";
import type { SearchListing } from "@/types/marketplace-public";
import { filtersToSearchParams, type SearchFilters } from "@/lib/marketplace/url";

type Initial = {
  results: SearchListing[];
  total: number;
  page: number;
  limit: number;
  pageCount: number;
};

type View = "list" | "map" | "split";

const VIEW_LABELS: Record<View, string> = { list: "List", split: "Split", map: "Map" };

const PROPERTY_TYPES: { value: string; label: string }[] = [
  { value: "house", label: "House" },
  { value: "apartment", label: "Apartment" },
  { value: "townhouse", label: "Townhouse" },
  { value: "unit", label: "Unit" },
  { value: "section", label: "Section" },
  { value: "lifestyle", label: "Lifestyle" },
];

// How long to wait after the last key press before searching
const TYPING_DELAY_MS = 400;

/**
 * Waits until the user stops typing before calling onChange.
 * Each field (search, min price, max price) gets its own timer.
 */
function useDebouncedPatch(onChange: (p: Partial<SearchFilters>) => void) {
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const latest = useRef(onChange);
  latest.current = onChange;

  // Cancel any waiting searches if the filters are removed from the page
  useEffect(() => {
    const t = timers.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  return (field: string, p: Partial<SearchFilters>) => {
    clearTimeout(timers.current[field]);
    timers.current[field] = setTimeout(() => latest.current(p), TYPING_DELAY_MS);
  };
}

// Shared Sunday style for the filter fields
const field =
  "h-10 rounded-full border border-slate-200 bg-surface px-4 text-sm font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15";

export default function SearchView({
  initialFilters,
  initialResults,
}: {
  initialFilters: SearchFilters;
  initialResults: Initial;
}) {
  const router = useRouter();
  const pathname = usePathname();

  const [view, setView] = useState<View>("split");
  const [filters, setFilters] = useState<SearchFilters>(initialFilters);
  const [data, setData] = useState<Initial>(initialResults);
  const [loading, setLoading] = useState(false);
  // false when the latest search came from moving the map, so the map stays put
  const [fitToResults, setFitToResults] = useState(true);
  // Changing this resets the filter fields (used by "Clear")
  const [filtersKey, setFiltersKey] = useState(0);
  const [, startTransition] = useTransition();
  const isFirst = useRef(true);

  const queryString = useMemo(() => filtersToSearchParams(filters).toString(), [filters]);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      return;
    }
    startTransition(() => {
      router.replace(`${pathname}?${queryString}`, { scroll: false });
    });
    refetch();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryString]);

  async function refetch() {
    setLoading(true);
    try {
      const r = await fetch(`/api/marketplace/search?${queryString}`);
      if (!r.ok) throw new Error("Search failed");
      const j = await r.json();
      setData(j);
    } catch (e: any) {
      toast.error(e.message ?? "Could not update results");
    } finally {
      setLoading(false);
    }
  }

  function patch(p: Partial<SearchFilters>) {
    setFitToResults(true);
    setFilters((f) => ({ ...f, ...p, page: 1 }));
  }

  function clearFilters() {
    setFitToResults(true);
    setFilters({ sort: "best", page: 1 });
    setFiltersKey((k) => k + 1); // also empties the search and price boxes
    toast.success("Filters cleared");
  }

  const activeFilterCount = [
    filters.q,
    filters.suburb,
    filters.beds,
    filters.baths,
    filters.minPrice,
    filters.maxPrice,
    filters.propertyType,
    filters.readyToBuy,
  ].filter(Boolean).length;

  // Wider grid when the map is hidden
  const gridCols = view === "list" ? "sm:grid-cols-2 lg:grid-cols-3" : "sm:grid-cols-2";

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-widest text-sunday-purple">BUY PRIVATELY</p>
          <h1 className="mt-2 text-3xl sm:text-4xl" aria-live="polite">
            {loading ? (
              <span className="inline-flex items-center gap-3">
                <Spinner size="md" /> Searching…
              </span>
            ) : (
              <>
                {data.total.toLocaleString("en-NZ")}{" "}
                {data.total === 1 ? "property" : "properties"}
              </>
            )}
          </h1>
          <p className="mt-1 text-slate-600">Independent listings across New Zealand</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SaveSearchButton filters={filters} />
          <ViewToggle view={view} onChange={setView} />
        </div>
      </header>

      <Filters
        key={filtersKey}
        filters={filters}
        onChange={patch}
        activeCount={activeFilterCount}
        onClear={clearFilters}
      />

      <div className={view === "split" ? "mt-6 grid gap-6 lg:grid-cols-[1fr_1fr]" : "mt-6"}>
        {(view === "list" || view === "split") && (
          <div className="space-y-6">
            {loading && data.results.length === 0 ? (
              <div className={"grid gap-5 " + gridCols}>
                {Array.from({ length: 4 }).map((_, i) => (
                  <ListingCardSkeleton key={i} />
                ))}
              </div>
            ) : data.results.length === 0 ? (
              <EmptyState onClear={clearFilters} hasFilters={activeFilterCount > 0} filters={filters} />
            ) : (
              <div className={"grid gap-5 " + gridCols}>
                {data.results.map((l) => (
                  <ListingCard key={l.id} listing={l} />
                ))}
              </div>
            )}
            <Pagination
              page={data.page}
              pageCount={data.pageCount}
              onChange={(p) => setFilters((f) => ({ ...f, page: p }))}
            />
          </div>
        )}

        {(view === "map" || view === "split") && (
          <div
            className={
              "sticky top-24 overflow-hidden rounded-[28px] bg-surface-2 shadow-md " +
              (view === "map" ? "h-[75vh]" : "h-[70vh]")
            }
          >
            <MapCanvas
              listings={data.results}
              fitToResults={fitToResults}
              onBboxChange={(bbox) => {
                setFitToResults(false);
                setFilters((f) => ({ ...f, bbox, page: 1 }));
              }}
            />
          </div>
        )}
      </div>
    </main>
  );
}

function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div role="group" aria-label="Results view" className="inline-flex gap-1 rounded-full bg-surface p-1 shadow-sm ring-1 ring-inset ring-slate-200">
      {(["list", "split", "map"] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={view === v}
          onClick={() => onChange(v)}
          className={
            "rounded-full px-4 py-2 text-sm font-bold transition " +
            (view === v ? "bg-sunday-purple text-white shadow-sm" : "text-slate-600 hover:text-sunday-purple")
          }
        >
          {VIEW_LABELS[v]}
        </button>
      ))}
    </div>
  );
}

function Filters({
  filters,
  onChange,
  activeCount,
  onClear,
}: {
  filters: SearchFilters;
  onChange: (p: Partial<SearchFilters>) => void;
  activeCount: number;
  onClear: () => void;
}) {
  const debounced = useDebouncedPatch(onChange);

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-[24px] bg-surface p-3 shadow-md">
      <div className="relative min-w-[240px] flex-1">
        <span aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
          🔍
        </span>
        <input
          defaultValue={filters.q ?? ""}
          aria-label="Search address, suburb or keyword"
          placeholder="Search address, suburb, keyword…"
          onChange={(e) => debounced("q", { q: e.target.value.trim() || undefined })}
          className={field + " w-full bg-background pl-11 font-normal"}
        />
      </div>

      <select
        aria-label="Bedrooms"
        value={filters.beds ?? ""}
        onChange={(e) => onChange({ beds: e.target.value ? Number(e.target.value) : undefined })}
        className={field}
      >
        <option value="">Any beds</option>
        {[1, 2, 3, 4, 5].map((n) => (
          <option key={n} value={n}>
            {n}+ beds
          </option>
        ))}
      </select>

      <select
        aria-label="Bathrooms"
        value={filters.baths ?? ""}
        onChange={(e) => onChange({ baths: e.target.value ? Number(e.target.value) : undefined })}
        className={field}
      >
        <option value="">Any baths</option>
        {[1, 2, 3].map((n) => (
          <option key={n} value={n}>
            {n}+ baths
          </option>
        ))}
      </select>

      <input
        type="number"
        aria-label="Minimum price"
        defaultValue={filters.minPrice ?? ""}
        placeholder="Min $"
        onChange={(e) =>
          debounced("minPrice", { minPrice: e.target.value ? Number(e.target.value) : undefined })
        }
        className={field + " w-28 font-normal"}
      />
      <input
        type="number"
        aria-label="Maximum price"
        defaultValue={filters.maxPrice ?? ""}
        placeholder="Max $"
        onChange={(e) =>
          debounced("maxPrice", { maxPrice: e.target.value ? Number(e.target.value) : undefined })
        }
        className={field + " w-28 font-normal"}
      />

      <select
        aria-label="Property type"
        value={filters.propertyType ?? ""}
        onChange={(e) => onChange({ propertyType: e.target.value || undefined })}
        className={field}
      >
        <option value="">Any type</option>
        {PROPERTY_TYPES.map((t) => (
          <option key={t.value} value={t.value}>
            {t.label}
          </option>
        ))}
      </select>

      <label
        className={
          "flex h-10 cursor-pointer items-center gap-2 rounded-full border px-4 text-sm font-semibold shadow-sm transition " +
          (filters.readyToBuy
            ? "border-sunday-purple bg-blue-50 text-sunday-purple"
            : "border-slate-200 bg-surface text-slate-700 hover:border-slate-300")
        }
      >
        <input
          type="checkbox"
          checked={!!filters.readyToBuy}
          onChange={(e) => onChange({ readyToBuy: e.target.checked || undefined })}
          className="h-4 w-4 accent-sunday-purple"
        />
        Ready to buy
      </label>

      <select
        aria-label="Sort results"
        value={filters.sort ?? "best"}
        onChange={(e) => onChange({ sort: e.target.value as SearchFilters["sort"] })}
        className={field + " ml-auto"}
      >
        <option value="best">Best match</option>
        <option value="newest">Newest</option>
        <option value="price_asc">Price: low to high</option>
        <option value="price_desc">Price: high to low</option>
      </select>

      {activeCount > 0 && (
        <Button size="sm" variant="ghost" onClick={onClear}>
          Clear ({activeCount})
        </Button>
      )}
    </div>
  );
}

function EmptyState({
  onClear,
  hasFilters,
  filters,
}: {
  onClear: () => void;
  hasFilters: boolean;
  filters: SearchFilters;
}) {
  const linkBtn =
    "inline-flex h-11 items-center justify-center rounded-full border border-slate-200 bg-white px-6 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple";
  return (
    <div className="rounded-[28px] bg-sunday-peach-soft p-8 text-center sm:p-12">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">
        <span aria-hidden="true">{"\u{1F3E1}"}</span>
      </div>
      <h2 className="text-xl">{hasFilters ? "No homes match your search" : "No homes here yet"}</h2>
      <p className="mt-2 text-slate-600">
        Be first to hear when a home is listed here.
        {hasFilters ? " Or try widening your filters." : ""}
      </p>
      <div className="mt-6 flex justify-center">
        <SaveSearchButton filters={filters} variant="primary" />
      </div>
      <div className="mt-4 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {hasFilters && (
          <Button variant="secondary" onClick={onClear}>
            Clear all filters
          </Button>
        )}
        <Link href="/buy/auckland" className={linkBtn}>
          Browse suburbs
        </Link>
      </div>
      <p className="mt-6 text-sm text-slate-600">
        Own a home too?{" "}
        <Link href="/valuation" className="font-bold text-sunday-purple hover:underline">
          Get a free valuation
        </Link>
      </p>
    </div>
  );
}

function Pagination({
  page,
  pageCount,
  onChange,
}: {
  page: number;
  pageCount: number;
  onChange: (p: number) => void;
}) {
  if (pageCount <= 1) return null;
  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-4 pt-2">
      <Button size="sm" variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← Previous
      </Button>
      <span className="text-sm text-slate-600">
        Page <strong className="text-slate-900">{page}</strong> of{" "}
        <strong className="text-slate-900">{pageCount}</strong>
      </span>
      <Button size="sm" variant="secondary" disabled={page >= pageCount} onClick={() => onChange(page + 1)}>
        Next →
      </Button>
    </nav>
  );
}
