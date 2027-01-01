"use client";

import React, { useState, useEffect, useRef } from "react";
import ValuationResultCard from "./ValuationResultCard";
import { pillPrimary } from "@/components/account/styles";
import { parseRetryAfterSeconds, searchPausedMessage } from "@/lib/valuation/searchCooldown";

// -- Types ---------------------------------------------------------------

type Suggestion = {
  unit_of_property_id: string | null;
  akl_key: string | null;
  situation_name: string;
  capital_value: number | null;
  source: string;
};

type ValuationApiResponse = {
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
};

type ResultShape = {
  matchedAddress: string;
  dvrRecordId: string;
  valuation: ValuationApiResponse;
};

// -- Helpers -------------------------------------------------------------

function cleanAddress(addr: string | null | undefined): string {
  if (!addr) return "";
  return addr.replace(/\r|\n/g, ", ").replace(/,\s*,/g, ",").trim();
}

const LIMIT_MESSAGE = "You've reached today's limit of free estimates. Sign in for more, or try again tomorrow.";

// -- Component -----------------------------------------------------------

export default function ValuationSearch() {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ResultShape | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Shown when the server says there have been too many address searches (HTTP 429)
  const [searchNote, setSearchNote] = useState<string | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  // No address searches are sent before this time after a "too many searches" answer
  const pausedUntil = useRef(0);
  const pausedText = useRef("");

  // -- Address from the home page hero (?address=...) ---------------------
  // Fills the box and shows matching addresses. It doesn't run an estimate
  // by itself, so the visitor still picks the exact property (and no free
  // estimate is used up by accident).
  useEffect(() => {
    const fromLink = new URLSearchParams(window.location.search).get("address");
    const address = (fromLink ?? "").trim().slice(0, 200);
    if (address.length >= 3) {
      setQuery(address);
      inputRef.current?.focus();
    }
  }, []);

  // -- Debounced address search -------------------------------------------
  // Each new search cancels the one before it, so an older, slower answer can
  // never replace the suggestions for what is now in the box.
  useEffect(() => {
    if (result && cleanAddress(result.matchedAddress) === query) {
      setSuggestions([]);
      setShowSuggestions(false);
      setLoadingSuggestions(false);
      return;
    }

    if (query.trim().length < 3) {
      setSuggestions([]);
      setShowSuggestions(false);
      setLoadingSuggestions(false);
      setSearchNote(null);
      return;
    }

    // Told to slow down a moment ago? Say so instead of asking again.
    if (Date.now() < pausedUntil.current) {
      setSuggestions([]);
      setShowSuggestions(false);
      setLoadingSuggestions(false);
      setSearchNote(pausedText.current);
      return;
    }

    setSearchNote(null);

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoadingSuggestions(true);
        const res = await fetch(`/api/valuation/search?q=${encodeURIComponent(query)}&limit=8`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (res.status === 429) {
          const seconds = parseRetryAfterSeconds(res.headers.get("Retry-After"));
          pausedUntil.current = Date.now() + seconds * 1000;
          pausedText.current = searchPausedMessage(seconds);
          setSuggestions([]);
          setShowSuggestions(false);
          setSearchNote(pausedText.current);
          return;
        }

        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        if (controller.signal.aborted) return;
        setSuggestions(data.results || []);
        setShowSuggestions(true);
        setHighlightedIndex(-1);
      } catch {
        if (controller.signal.aborted) return;
        setSuggestions([]);
      } finally {
        if (!controller.signal.aborted) setLoadingSuggestions(false);
      }
    }, 400);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, result]);

  // -- Close suggestions on outside click ---------------------------------
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // -- Keyboard navigation ------------------------------------------------
  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!showSuggestions || suggestions.length === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev < suggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : suggestions.length - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (highlightedIndex >= 0) {
        handleSelect(suggestions[highlightedIndex]);
      } else if (query.length >= 3) {
        runValuationByAddress(query);
      }
    } else if (e.key === "Escape") {
      setShowSuggestions(false);
    }
  };

  // -- Run valuation from selected suggestion -----------------------------
  const handleSelect = async (item: Suggestion) => {
    setQuery(cleanAddress(item.situation_name));
    setSuggestions([]);
    setShowSuggestions(false);
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const body: Record<string, unknown> = {
        options: { include_comps: true },
      };

      if (item.unit_of_property_id) {
        body.unit_of_property_id = item.unit_of_property_id;
      } else if (item.akl_key) {
        body.akl_key = item.akl_key;
      } else {
        body.address = item.situation_name;
      }

      const res = await fetch("/api/valuation/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (res.status === 429) {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? LIMIT_MESSAGE);
        return;
      }
      if (!res.ok) throw new Error("Valuation failed");

      const data: ValuationApiResponse = await res.json();
      setResult({
        matchedAddress: cleanAddress(data.subject?.address ?? item.situation_name),
        dvrRecordId: data.subject?.unit_of_property_id ?? "",
        valuation: data,
      });
    } catch {
      setError("Valuation failed. Please try again.");
    } finally {
      setLoading(false);
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  // -- Run valuation by free-text address ---------------------------------
  const runValuationByAddress = async (addr: string) => {
    setShowSuggestions(false);
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await fetch("/api/valuation/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          address: addr,
          options: { include_comps: true },
        }),
      });

      if (res.status === 429) {
        const j = await res.json().catch(() => ({}));
        setError(j.error ?? LIMIT_MESSAGE);
        return;
      }
      if (!res.ok) throw new Error("Valuation failed");

      const data: ValuationApiResponse = await res.json();
      setResult({
        matchedAddress: cleanAddress(data.subject?.address ?? addr),
        dvrRecordId: data.subject?.unit_of_property_id ?? "",
        valuation: data,
      });
    } catch {
      setError("Valuation failed. Please try again.");
    } finally {
      setLoading(false);
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.length < 3) return;
    runValuationByAddress(query);
  };

  const handleClear = () => {
    setQuery("");
    setSuggestions([]);
    setShowSuggestions(false);
    setResult(null);
    setError(null);
    setSearchNote(null);
    inputRef.current?.focus();
  };

  // -- Render --------------------------------------------------------------

  return (
    <div ref={containerRef} className="w-full space-y-6">
      {/* -- Search input -- */}
      <form onSubmit={handleSubmit} className="relative">
        <div className="flex flex-col gap-2 rounded-[24px] bg-background p-2 sm:flex-row sm:rounded-full">
          <div className="relative flex-1">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            >
              {"\u{1F50D}"}
            </span>
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                // Hide old valuation card when typing a new address
                if (result && e.target.value !== result.matchedAddress) {
                  setResult(null);
                }
              }}
              onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
              onKeyDown={handleKeyDown}
              aria-label="Property address"
              aria-autocomplete="list"
              aria-expanded={showSuggestions}
              placeholder="Enter an address, e.g. 12 Queen Street Auckland"
              autoComplete="off"
              className="h-12 w-full rounded-full border border-slate-200 bg-surface pl-11 pr-10 text-base text-foreground shadow-sm transition placeholder:text-slate-400 hover:border-slate-300 focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15 sm:text-sm"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-lg leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                {"\u00D7"}
              </button>
            )}
          </div>
          <button type="submit" disabled={loading || query.length < 3} className={pillPrimary + " h-12 px-7"}>
            {loading ? "Valuing\u2026" : "Get estimate"}
          </button>
        </div>

        {/* -- Autocomplete dropdown -- */}
        {showSuggestions && (suggestions.length > 0 || loadingSuggestions) && (
          <div
            role="listbox"
            className="absolute left-0 right-0 top-full z-[100] mt-2 max-h-80 overflow-y-auto rounded-2xl bg-surface p-1.5 shadow-2xl ring-1 ring-slate-200"
          >
            {loadingSuggestions && <div className="p-3 text-sm text-slate-500">Searching{"\u2026"}</div>}
            {!loadingSuggestions &&
              suggestions.map((s, i) => {
                const isHighlighted = i === highlightedIndex;
                return (
                  <div
                    key={`${s.unit_of_property_id ?? s.akl_key ?? i}`}
                    role="option"
                    aria-selected={isHighlighted}
                    onMouseDown={() => handleSelect(s)}
                    onMouseEnter={() => setHighlightedIndex(i)}
                    className={
                      "cursor-pointer rounded-xl px-4 py-3 text-sm transition " +
                      (isHighlighted ? "bg-blue-50" : "hover:bg-slate-50")
                    }
                  >
                    <div className="font-semibold text-slate-900">{cleanAddress(s.situation_name)}</div>
                    <div className="mt-1 flex items-center gap-2">
                      {s.capital_value != null && (
                        <span className="text-xs text-slate-500">CV ${s.capital_value.toLocaleString("en-NZ")}</span>
                      )}
                      <span
                        className={
                          "rounded-full px-2 py-0.5 text-xs font-bold " +
                          (s.source === "AUCKLAND_COUNCIL"
                            ? "bg-sunday-peach-soft text-slate-800"
                            : "bg-blue-50 text-sunday-purple")
                        }
                      >
                        {s.source === "AUCKLAND_COUNCIL" ? "Auckland Council" : "LINZ DVR"}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </form>

      {/* -- Address search paused (too many searches) -- */}
      {searchNote && (
        <div role="status" aria-live="polite" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-800">
          {searchNote} You can still choose Get estimate.
        </div>
      )}

      {/* -- Error -- */}
      {error && (
        <div role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* -- Loading -- */}
      {loading && (
        <div className="flex items-center justify-center gap-2 text-sm font-semibold text-sunday-purple" aria-live="polite">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-b-transparent" />
          Calculating valuation{"\u2026"}
        </div>
      )}

      {/* -- Result -- */}
      {result && !loading && (
        <div className="border-t border-slate-200/70 pt-6">
          <ValuationResultCard
            matchedAddress={result.matchedAddress}
            dvrRecordId={result.dvrRecordId}
            valuation={result.valuation}
          />
        </div>
      )}
    </div>
  );
}
