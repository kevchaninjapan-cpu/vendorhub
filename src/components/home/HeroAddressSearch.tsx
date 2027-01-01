"use client";

// src/components/home/HeroAddressSearch.tsx
// Address box for the home page hero. It suggests matching addresses as you type,
// using the same search the free valuation page uses (/api/valuation/search).
// Choosing an address, or pressing the button, opens the valuation page with the
// address filled in. No estimate is run here, so no free estimate is used up by accident.
//
// Without JavaScript it is still a normal form that opens /valuation?address=...
// Each new keystroke cancels the previous request, so an old answer can never
// replace a newer one.
//
// To feel quicker (the server search itself takes about half a second):
// - answers are remembered for this visit, so retyping or deleting a letter is instant
// - earlier suggestions stay on screen (dimmed) while new ones load
// - nothing is sent until there is a word of 3 or more letters ("12 q" is slow for the database)
// - "Searching addresses..." and "No matching addresses" are shown, so the box never looks stuck
//
// If the server says there have been too many searches (HTTP 429), the box says so,
// stops sending searches until the wait is over, and the button still works.

import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { parseRetryAfterSeconds, searchPausedMessage } from "@/lib/valuation/searchCooldown";

type Suggestion = {
  unit_of_property_id: string | null;
  akl_key: string | null;
  situation_name: string;
};

const MIN_CHARS = 3;
const DEBOUNCE_MS = 300;
const LIMIT = 6;
const CACHE_MAX = 60;

/**
 * A search is only worth sending once there is a real word in it (3 or more letters).
 * "12 q" would make the database read most of the Auckland table, so wait for "12 que".
 */
function hasSearchableWord(text: string): boolean {
  return /\p{L}{3,}/u.test(text);
}

function cleanAddress(addr: string | null | undefined): string {
  if (!addr) return "";
  return addr.replace(/\r|\n/g, ", ").replace(/,\s*,/g, ",").trim();
}

const btnPrimary =
  "inline-flex h-12 items-center justify-center rounded-full bg-sunday-purple px-7 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700";

export default function HeroAddressSearch() {
  const router = useRouter();
  const listId = useId();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [noMatch, setNoMatch] = useState(false);
  const [paused, setPaused] = useState<string | null>(null);
  const [active, setActive] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const skipNext = useRef(false);
  const cache = useRef<Map<string, Suggestion[]>>(new Map());
  // When the server last told us to slow down: no searches are sent before this time.
  const pausedUntil = useRef(0);
  const pausedText = useRef("");

  // Look up addresses (debounced). The cleanup cancels any request still in flight.
  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false;
      setLoading(false);
      return;
    }

    const q = query.trim();
    if (q.length < MIN_CHARS || !hasSearchableWord(q)) {
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      setNoMatch(false);
      setPaused(null);
      return;
    }

    // Seen this one already? Show it straight away, no waiting (and no search is used).
    const key = q.toLowerCase();
    const cached = cache.current.get(key);
    if (cached) {
      setSuggestions(cached);
      setActive(-1);
      setOpen(true);
      setLoading(false);
      setNoMatch(cached.length === 0);
      setPaused(null);
      return;
    }

    // Told to slow down a moment ago? Say so and wait, instead of asking again.
    if (Date.now() < pausedUntil.current) {
      setSuggestions([]);
      setLoading(false);
      setNoMatch(false);
      setPaused(pausedText.current);
      setOpen(true);
      return;
    }

    // Show that something is happening straight away. Old suggestions stay until new ones arrive.
    setPaused(null);
    setLoading(true);
    setNoMatch(false);
    setOpen(true);

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/valuation/search?q=${encodeURIComponent(q)}&limit=${LIMIT}`, {
          signal: controller.signal,
        });
        if (controller.signal.aborted) return;

        if (res.status === 429) {
          const seconds = parseRetryAfterSeconds(res.headers.get("Retry-After"));
          pausedUntil.current = Date.now() + seconds * 1000;
          pausedText.current = searchPausedMessage(seconds);
          setSuggestions([]);
          setNoMatch(false);
          setPaused(pausedText.current);
          setOpen(true);
          return;
        }

        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        if (controller.signal.aborted) return;
        const list = Array.isArray(data.results) ? (data.results as Suggestion[]) : [];

        // Remember this answer for the visit (keep the memory small)
        const map = cache.current;
        if (map.size >= CACHE_MAX) {
          const oldest = map.keys().next().value;
          if (oldest !== undefined) map.delete(oldest);
        }
        map.set(key, list);

        setSuggestions(list);
        setNoMatch(list.length === 0);
        setActive(-1);
        setOpen(true);
      } catch {
        // Cancelled requests are expected. Real failures just hide the list: the
        // button still works, so nobody is blocked.
        if (controller.signal.aborted) return;
        setSuggestions([]);
        setNoMatch(false);
        setOpen(false);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // Close the list when tapping or clicking elsewhere
  useEffect(() => {
    const onPointer = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    return () => document.removeEventListener("pointerdown", onPointer);
  }, []);

  function go(address: string) {
    const a = address.trim().slice(0, 200);
    if (a.length < MIN_CHARS) return;
    router.push(`/valuation?address=${encodeURIComponent(a)}`);
  }

  function choose(s: Suggestion) {
    const address = cleanAddress(s.situation_name);
    if (address !== query) skipNext.current = true;
    setQuery(address);
    setOpen(false);
    setLoading(false);
    go(address);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setOpen(false);
      return;
    }
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i < suggestions.length - 1 ? i + 1 : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i > 0 ? i - 1 : suggestions.length - 1));
    } else if (e.key === "Enter" && active >= 0) {
      e.preventDefault();
      choose(suggestions[active]);
    }
  }

  const enough = query.trim().length >= MIN_CHARS;
  const showList = open && suggestions.length > 0;
  const showPaused = open && !!paused && suggestions.length === 0 && enough;
  const showSearching = open && loading && !paused && suggestions.length === 0 && enough;
  const showNoMatch = open && !loading && !paused && noMatch && enough;

  const status = showPaused
    ? `${paused} You can still choose Get my free valuation.`
    : showSearching
      ? "Searching addresses"
      : showNoMatch
        ? "No matching addresses. You can still choose Get my free valuation."
        : showList && !loading
          ? `${suggestions.length} ${suggestions.length === 1 ? "address" : "addresses"} found. Use the up and down arrow keys to choose.`
          : "";

  const panel =
    "absolute inset-x-0 top-full z-30 mt-2 rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200";

  return (
    <div ref={containerRef} className="relative mt-8">
      <form
        action="/valuation"
        method="get"
        onSubmit={(e) => {
          e.preventDefault();
          go(query);
        }}
        className="rounded-[28px] bg-white p-2 shadow-md sm:flex sm:items-center sm:gap-2"
      >
        <label htmlFor="hero-address" className="sr-only">
          Your property address
        </label>
        <input
          id="hero-address"
          name="address"
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-busy={loading}
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder="Enter your address"
          required
          minLength={MIN_CHARS}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => (suggestions.length > 0 || noMatch || !!paused) && setOpen(true)}
          className="h-12 w-full min-w-0 rounded-full bg-transparent px-5 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-sunday-purple/15"
        />
        <button type="submit" className={btnPrimary + " mt-2 w-full shrink-0 sm:mt-0 sm:w-auto"}>
          Get my free valuation
        </button>
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>

      {showPaused && (
        <div className={panel + " px-4 py-3 text-sm text-slate-600"} aria-hidden="true">
          {paused} You can still choose <span className="font-bold">Get my free valuation</span>.
        </div>
      )}

      {showSearching && (
        <div className={panel + " px-4 py-3 text-sm font-semibold text-slate-600"} aria-hidden="true">
          Searching addresses...
        </div>
      )}

      {showNoMatch && (
        <div className={panel + " px-4 py-3 text-sm text-slate-600"} aria-hidden="true">
          No matching addresses. You can still choose <span className="font-bold">Get my free valuation</span>.
        </div>
      )}

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Matching addresses"
          className={
            panel +
            " max-h-72 overflow-y-auto p-1.5 transition-opacity " +
            (loading ? "opacity-60" : "opacity-100")
          }
        >
          {suggestions.map((s, i) => (
            <li
              key={`${s.unit_of_property_id ?? s.akl_key ?? "x"}-${i}`}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                // Keep focus in the box and pick before the list closes on blur
                e.preventDefault();
                choose(s);
              }}
              onMouseEnter={() => setActive(i)}
              className={
                "cursor-pointer rounded-xl px-4 py-3 text-sm font-semibold text-slate-900 transition " +
                (i === active ? "bg-blue-50" : "hover:bg-slate-50")
              }
            >
              {cleanAddress(s.situation_name)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
