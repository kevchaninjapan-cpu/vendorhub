// src/components/auth/AuthShell.tsx
// Page frame for the sign-in, sign-up and password pages: logo bar, soft
// background shapes and a centred white card.
import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  eyebrow?: string;
  title: string;
  intro?: ReactNode;
  headerLink?: { href: string; label: string };
  children: ReactNode;
};

export default function AuthShell({ eyebrow, title, intro, headerLink, children }: Props) {
  return (
    <main className="relative min-h-screen overflow-hidden bg-background">
      {/* Soft shapes behind the card (decoration only) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-sunday-peach-soft blur-3xl" />
        <div className="absolute -right-20 bottom-10 h-80 w-80 rounded-full bg-sunday-mint blur-3xl" />
      </div>

      <header className="relative mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-slate-900">
          <span aria-hidden="true" className="h-3 w-3 rounded-full bg-sunday-purple" />
          VendorHub
        </Link>
        {headerLink && (
          <Link
            href={headerLink.href}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
          >
            {headerLink.label}
          </Link>
        )}
      </header>

      <section className="relative mx-auto max-w-md px-4 pb-20 pt-6 sm:px-6 sm:pt-12">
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
  );
}
