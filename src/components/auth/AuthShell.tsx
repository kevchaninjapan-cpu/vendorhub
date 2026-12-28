// src/components/auth/AuthShell.tsx
// Page frame for the sign-in, sign-up and password pages: the shared site
// header (same as the landing page), soft background shapes and a centred white card.

import type { ReactNode } from "react";
import SiteHeader from "@/components/SiteHeader";

type Props = {
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  /** No longer shown: the shared header already has "Sign in" and "Start my sale",
   *  and each card has its own sign-in / create-account link. Kept so existing pages still compile. */
  headerLink?: { href: string; label: string };
  children: ReactNode;
};

export default function AuthShell({ eyebrow, title, intro, children }: Props) {
  return (
    <div className="min-h-screen bg-background text-slate-900">
      <SiteHeader />

      <main className="relative overflow-hidden">
        {/* Soft shapes behind the card (decoration only) */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-sunday-peach-soft blur-3xl" />
          <div className="absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-sunday-mint blur-3xl" />
        </div>

        <section className="relative mx-auto max-w-md px-4 pb-20 pt-10 sm:px-6 sm:pt-16">
          <div className="rounded-[28px] bg-white p-6 shadow-md sm:p-8">
            {eyebrow && (
              <p className="text-xs font-bold uppercase tracking-widest text-sunday-purple">{eyebrow}</p>
            )}
            <h1 className={(eyebrow ? "mt-2 " : "") + "text-3xl text-slate-900"}>{title}</h1>
            {intro && <div className="mt-2 text-sm text-slate-600">{intro}</div>}
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}
