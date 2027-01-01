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
import { useEffect, useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Suggestion = {
  unit_of_property_id: string | null;
  akl_key: string | null;
  situation_name: string;
};

const MIN_CHARS = 3;
const DEBOUNCE_MS = 300;
const LIMIT = 6;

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
  const [active, setActive] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const skipNext = useRef(false);

  // Look up addresses (debounced). The cleanup cancels any request still in flight.
  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false;
      return;
    }
    const q = query.trim();
    if (q.length < MIN_CHARS) {
      setSuggestions([]);
      setOpen(false);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/valuation/search?q=${encodeURIComponent(q)}&limit=${LIMIT}`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        if (controller.signal.aborted) return;
        setSuggestions(Array.isArray(data.results) ? (data.results as Suggestion[]) : []);
        setActive(-1);
        setOpen(true);
      } catch {
        // Cancelled requests are expected. Real failures just hide the list: the
        // button still works, so nobody is blocked.
        if (controller.signal.aborted) return;
        setSuggestions([]);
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

  const showList = open && suggestions.length > 0;
  const status = loading
    ? "Searching addresses"
    : showList
      ? `${suggestions.length} ${suggestions.length === 1 ? "address" : "addresses"} found. Use the up and down arrow keys to choose.`
      : "";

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
          aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
          autoComplete="off"
          placeholder="Enter your address"
          required
          minLength={MIN_CHARS}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          className="h-12 w-full min-w-0 rounded-full bg-transparent px-5 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-sunday-purple/15"
        />
        <button type="submit" className={btnPrimary + " mt-2 w-full shrink-0 sm:mt-0 sm:w-auto"}>
          Get my free valuation
        </button>
      </form>

      <p className="sr-only" role="status" aria-live="polite">
        {status}
      </p>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          aria-label="Matching addresses"
          className="absolute inset-x-0 top-full z-30 mt-2 max-h-72 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-2xl ring-1 ring-slate-200"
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
