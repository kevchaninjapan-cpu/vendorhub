"use client";

// src/components/home/StickyPhoneBar.tsx
// Phone-only bar fixed to the bottom of the screen with "Free valuation" (main
// action) and "Start my sale". It appears once the hero has scrolled away, and
// hides while someone is typing in a form (so it doesn't sit on top of the
// keyboard) and when the footer is on screen. Hidden on larger screens.

import Link from "next/link";
import { useEffect, useState } from "react";

const FORM_FIELDS = "input, textarea, select";

export default function StickyPhoneBar() {
  const [pastHero, setPastHero] = useState(false);
  const [atFooter, setAtFooter] = useState(false);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    // 1. Past the hero? Watch the hero section (the one holding the address box).
    const hero = document.getElementById("hero-address")?.closest("section") ?? null;
    let heroObs: IntersectionObserver | null = null;
    const onScroll = () => setPastHero(window.scrollY > 600);
    if (hero) {
      heroObs = new IntersectionObserver(([e]) => setPastHero(!e.isIntersecting), { threshold: 0 });
      heroObs.observe(hero);
    } else {
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    // 2. Footer on screen?
    const footer = document.querySelector("footer");
    let footObs: IntersectionObserver | null = null;
    if (footer) {
      footObs = new IntersectionObserver(([e]) => setAtFooter(e.isIntersecting), { threshold: 0 });
      footObs.observe(footer);
    }

    // 3. Typing in a form?
    const onFocusIn = (e: FocusEvent) => {
      if (e.target instanceof Element && e.target.matches(FORM_FIELDS)) setTyping(true);
    };
    const onFocusOut = () => setTyping(false);
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);

    return () => {
      heroObs?.disconnect();
      footObs?.disconnect();
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
    };
  }, []);

  const show = pastHero && !atFooter && !typing;

  return (
    <div
      aria-hidden={!show}
      inert={!show}
      className={
        "fixed inset-x-0 bottom-0 z-40 border-t border-slate-200/70 bg-background/95 px-4 pt-3 shadow-[0_-8px_24px_rgba(15,23,42,0.08)] backdrop-blur-md transition-transform duration-300 motion-reduce:transition-none lg:hidden " +
        (show ? "translate-y-0" : "translate-y-full")
      }
      style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <div className="mx-auto flex max-w-md gap-2">
        <Link
          href="/valuation"
          className="inline-flex h-12 flex-1 items-center justify-center rounded-full bg-sunday-purple px-4 text-sm font-bold text-white shadow-md transition hover:bg-blue-700"
        >
          Free valuation
        </Link>
        <Link
          href="/pricing#packs"
          className="inline-flex h-12 flex-1 items-center justify-center rounded-full border border-slate-200 bg-white px-4 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
        >
          Start my sale
        </Link>
      </div>
    </div>
  );
}
