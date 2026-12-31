// src/app/(site)/buying/page.tsx
// "How buying works": the buyer's front door. Plain copy only; nothing here
// promises features that aren't built (no alerts, no video viewings).
import Link from "next/link";
import type { Metadata } from "next";
import { FaqList } from "@/components/home/FaqSection";
import { BUYER_FAQS } from "@/components/help/faqs";

export const metadata: Metadata = {
  title: "How buying works | VendorHub",
  description:
    "Buy a home direct from the owner. See how searching, viewing and making an offer work on VendorHub.",
};

const TRUST = ["Talk directly to the owner", "Free for buyers", "Look for the Ready to buy badge", "Email alerts for new homes"];

const STEPS = [
  { n: "01", title: "Find a home", desc: "Search by suburb or on the map, save the ones you like, and set up an email alert for new homes." },
  { n: "02", title: "Ask and view", desc: "Message the owner and book an open home or a private viewing." },
  {
    n: "03",
    title: "Get verified",
    desc: "A quick identity check shows owners you're a genuine buyer. You need it before you can make an offer.",
  },
  {
    n: "04",
    title: "Make an offer",
    desc: "Send your offer and negotiate with the owner in one place. Your lawyer prepares or checks the formal agreement.",
  },
];

const WHY = [
  { title: "Talk to the person who knows the home", desc: "Ask the owner your questions directly and get straight answers." },
  { title: "No agent in the middle", desc: "You deal with the owner, so there's nobody between you and the person selling." },
  { title: "Offers in writing", desc: "Every offer and reply is kept on one clear timeline you can look back on." },
];

const CHECKS = [
  "Talk to a lawyer or conveyancer early.",
  "Read the documents the owner has uploaded, such as the LIM and record of title.",
  "Think about getting a building inspection.",
  "Check your finance with your bank.",
  "Never pay a deposit to the owner directly. Your lawyer will explain where it goes.",
];

const btnPrimary =
  "inline-flex h-12 items-center justify-center rounded-full bg-sunday-purple px-7 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700";

export default function BuyingPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12 sm:py-20">
      {/* Hero */}
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">BUYING</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">Buy direct from the owner.</h1>
        <p className="mt-4 text-lg text-slate-600">
          No agent in the middle. Ask questions, book viewings and make offers straight to the person selling.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/buy" className={btnPrimary}>
            Browse homes
          </Link>
        </div>
        <ul className="mt-8 flex flex-wrap gap-2.5" aria-label="Why buy on VendorHub">
          {TRUST.map((t) => (
            <li
              key={t}
              className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm"
            >
              <span
                aria-hidden="true"
                className="flex h-5 w-5 items-center justify-center rounded-full bg-sunday-mint text-xs font-bold text-emerald-700"
              >
                {"\u2713"}
              </span>
              {t}
            </li>
          ))}
        </ul>
      </div>

      {/* Steps */}
      <section className="mt-20" aria-labelledby="steps-heading">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">HOW IT WORKS</p>
        <h2 id="steps-heading" className="mt-2 text-3xl sm:text-4xl">
          From search to offer, in four steps
        </h2>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-[28px] bg-white p-6 shadow-md sm:p-7">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sunday-purple text-lg font-extrabold text-white">
                {s.n}
              </span>
              <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
              <p className="mt-2 text-slate-600">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Why buyers like it */}
      <section className="mt-20" aria-labelledby="why-heading">
        <h2 id="why-heading" className="text-3xl sm:text-4xl">
          Why buyers like private sales
        </h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-3">
          {WHY.map((w) => (
            <li key={w.title} className="rounded-[28px] bg-blue-50 p-6">
              <h3 className="text-lg font-bold text-slate-900">{w.title}</h3>
              <p className="mt-2 text-sm text-slate-700">{w.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Alerts */}
      <section className="mt-20 rounded-[28px] bg-blue-50 p-6 sm:p-8" aria-labelledby="alerts-heading">
        <h2 id="alerts-heading" className="text-2xl">
          Be first to hear about new homes
        </h2>
        <p className="mt-3 text-slate-700">
          Search for homes, then choose <strong>Get alerts for this search</strong>. We&apos;ll email you when a new
          home matches.
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
          <li>At most one email a day, and only when something new matches.</li>
          <li>Street addresses that owners have hidden are never shown.</li>
          <li>Pause or delete an alert any time from your account.</li>
        </ul>
        <Link href="/buy" className={btnPrimary + " mt-6"}>
          Find homes and set up an alert
        </Link>
      </section>

      {/* Before you make an offer */}
      <section className="mt-20 rounded-[28px] bg-sunday-mint p-6 sm:p-8" aria-labelledby="checks-heading">
        <h2 id="checks-heading" className="text-2xl">
          Before you make an offer
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
          {CHECKS.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-slate-600">
          This is general information, not legal advice. Talk to a lawyer or conveyancer about your purchase.{" "}
            <Link href="/buying/making-an-offer" className="font-bold text-sunday-purple hover:underline">
              Read the guide to making an offer
            </Link>
        </p>
      </section>

      {/* FAQs */}
      <section className="mt-20" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-3xl sm:text-4xl">
          Buying questions
        </h2>
        <div className="mt-8">
          <FaqList items={BUYER_FAQS} />
        </div>
        <p className="mt-6 text-sm text-slate-600">
          More answers are in the{" "}
          <Link href="/help#buying" className="font-bold text-sunday-purple hover:underline">
            help centre
          </Link>
          .
        </p>
      </section>

      {/* Final call to action */}
      <section className="mt-20 rounded-[32px] bg-sunday-purple px-6 py-14 text-center text-white shadow-xl sm:py-16">
        <h2 className="text-3xl sm:text-4xl">Ready to start looking?</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/85">Browse homes for sale straight from their owners.</p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/buy"
            className="inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-sm font-bold text-sunday-purple transition hover:-translate-y-0.5"
          >
            Browse homes
          </Link>
        </div>
        <p className="mt-6 text-sm text-white/80">
          Own a home too?{" "}
          <Link href="/valuation" className="font-bold text-white underline underline-offset-2">
            Get a free valuation
          </Link>
        </p>
      </section>
    </main>
  );
}
