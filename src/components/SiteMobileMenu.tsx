"use client";

// src/components/SiteMobileMenu.tsx
// Menu button and drop-down panel for phones and tablets (hidden on large screens).
// Closes when a link is chosen, when the page changes, or with the Escape key.
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { NAV_LINKS } from "@/components/siteNav";

export default function SiteMobileMenu() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const item =
    "block rounded-2xl px-4 py-3 text-base font-semibold text-slate-900 transition hover:bg-blue-50 hover:text-sunday-purple";

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="site-mobile-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
      >
        <span aria-hidden="true" className="text-lg leading-none">
          {open ? "\u2715" : "\u2630"}
        </span>
      </button>

      {open && (
        <nav
          id="site-mobile-menu"
          aria-label="Main"
          className="absolute inset-x-4 top-full z-50 mt-2 rounded-[28px] bg-white p-3 shadow-xl ring-1 ring-slate-100 sm:inset-x-6"
        >
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={item} onClick={() => setOpen(false)}>
              {l.label}
            </Link>
          ))}
          <div className="mt-2 grid gap-2 border-t border-slate-100 pt-3">
            <Link
              href="/pricing#packs"
              onClick={() => setOpen(false)}
              className="inline-flex h-12 items-center justify-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-md"
            >
              Start my sale
            </Link>
            <Link
              href="/signin"
              onClick={() => setOpen(false)}
              className="inline-flex h-12 items-center justify-center rounded-full border border-slate-200 px-6 text-sm font-bold text-slate-900"
            >
              Sign in
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
