// src/app/(site)/buying/making-an-offer/page.tsx
// A plain guide to making an offer. General information only, not legal advice.
// Everything here matches how offers work on VendorHub today.
import Link from "next/link";
import type { Metadata } from "next";
import { FaqList } from "@/components/home/FaqSection";

export const metadata: Metadata = {
  title: "Making an offer | VendorHub",
  description: "How to make an offer on a home on VendorHub: what to check first, what to include and what happens next.",
};

const BEFORE = [
  "Get verified. Only verified buyers can make offers. It's free and usually approved within one business day.",
  "Talk to a lawyer or conveyancer early, before you make an offer.",
  "Read the documents the owner has uploaded, such as the LIM (the council's property report) and the record of title.",
  "Think about a building inspection, and check your finance with your bank.",
  "Know the most you're prepared to pay, and decide which conditions you need.",
];

const INCLUDE = [
  { title: "Price", desc: "Your offer in New Zealand dollars. On homes with an asking price, offers must be at least 75% of it." },
  {
    title: "Conditions",
    desc: "Things that must be true for the sale to go ahead. You can choose subject to finance (your bank approves your loan), subject to building report (a building inspection you're happy with) and subject to LIM (the council report is satisfactory). An offer with none is unconditional. Only add conditions you need, because owners compare offers.",
  },
  { title: "Settlement date", desc: "The day you pay the balance and get the keys. Your lawyer can help you choose a realistic date." },
  { title: "Offer expiry", desc: "How long the owner has to reply. If they haven't replied by then, your offer lapses." },
  { title: "Notes", desc: "Anything the owner should know, such as chattels you'd like included." },
];

const STEPS = [
  { n: "01", title: "You send your offer", desc: "You'll see a summary to check before it goes to the owner." },
  { n: "02", title: "The owner replies", desc: "They can accept, counter with a different price, or decline. You'll get an email each time." },
  { n: "03", title: "You can respond", desc: "If they counter, you can accept it. You can also withdraw your offer while you're waiting for a reply." },
  { n: "04", title: "Your lawyer takes over", desc: "Once an offer is accepted, your lawyer prepares or checks the formal sale and purchase agreement." },
];

const FAQS = [
  {
    q: "Is my offer a signed agreement?",
    a: "No. Your offer starts a negotiation with the owner. The formal agreement is prepared and signed with your lawyer, which is why you should talk to one before you offer and before you sign.",
  },
  {
    q: "What if more than one buyer makes an offer?",
    a: "Owners can receive several offers. When an owner accepts one, the other active offers on that home are declined, and those buyers are told.",
  },
  {
    q: "Can I change my offer?",
    a: "You can withdraw it while you're waiting for a reply, and make a new one. If the owner counters, you can accept their price or decline it.",
  },
  {
    q: "Who holds my deposit?",
    a: "Deposits are normally paid into a lawyer's trust account and held under the terms of the agreement. Never pay a deposit directly to the owner. Your lawyer will confirm the amount, timing and account details.",
  },
  {
    q: "How will I know what's happening?",
    a: "Every offer and reply appears on one timeline under Offers in your account, and we email you when something changes.",
  },
];

const btnPrimary =
  "inline-flex h-12 items-center justify-center rounded-full bg-sunday-purple px-7 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700";
const btnOutline =
  "inline-flex h-12 items-center justify-center rounded-full border border-slate-200 bg-white px-7 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple";

export default function MakingAnOfferPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12 sm:py-20">
      <nav aria-label="Breadcrumb" className="text-sm font-semibold text-slate-500">
        <Link href="/buying" className="transition-colors hover:text-sunday-purple">
          Buying
        </Link>
        <span className="mx-2 text-slate-300">/</span>
        <span className="text-slate-700">Making an offer</span>
      </nav>

      <div className="mt-4 max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">OFFERS</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">How to make an offer</h1>
        <p className="mt-4 text-lg text-slate-600">
          What to check first, what to include, and what happens after you send it. You deal with the owner directly, and
          your lawyer looks after the formal agreement.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link href="/buy" className={btnPrimary}>
            Browse homes
          </Link>
          <Link href="/account/verify" className={btnOutline}>
            Get verified
          </Link>
        </div>
      </div>

      <section className="mt-16 rounded-[28px] bg-sunday-mint p-6 sm:p-8" aria-labelledby="before-heading">
        <h2 id="before-heading" className="text-2xl">
          Before you make an offer
        </h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
          {BEFORE.map((b) => (
            <li key={b}>{b}</li>
          ))}
        </ul>
      </section>

      <section className="mt-16" aria-labelledby="include-heading">
        <h2 id="include-heading" className="text-3xl sm:text-4xl">
          What goes in your offer
        </h2>
        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          {INCLUDE.map((i) => (
            <div key={i.title} className="rounded-[28px] bg-white p-6 shadow-md">
              <dt className="text-lg font-bold text-slate-900">{i.title}</dt>
              <dd className="mt-2 text-sm text-slate-600">{i.desc}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-16" aria-labelledby="steps-heading">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">WHAT HAPPENS NEXT</p>
        <h2 id="steps-heading" className="mt-2 text-3xl sm:text-4xl">
          From offer to agreement
        </h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-[28px] bg-white p-6 shadow-md">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sunday-purple text-lg font-extrabold text-white">
                {s.n}
              </span>
              <h3 className="mt-4 text-xl font-bold">{s.title}</h3>
              <p className="mt-2 text-slate-600">{s.desc}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-16" aria-labelledby="faq-heading">
        <h2 id="faq-heading" className="text-3xl sm:text-4xl">
          Offer questions
        </h2>
        <div className="mt-8">
          <FaqList items={FAQS} />
        </div>
      </section>

      <p className="mt-12 rounded-2xl bg-sunday-butter px-5 py-4 text-sm text-slate-800">
        This is general information, not legal advice. Talk to a lawyer or conveyancer about your purchase.
      </p>

      <section className="mt-12 rounded-[32px] bg-sunday-purple px-6 py-14 text-center text-white shadow-xl sm:py-16">
        <h2 className="text-3xl sm:text-4xl">Ready to find your home?</h2>
        <p className="mx-auto mt-3 max-w-xl text-white/85">Browse homes for sale straight from their owners.</p>
        <div className="mt-8 flex justify-center">
          <Link
            href="/buy"
            className="inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-sm font-bold text-sunday-purple transition hover:-translate-y-0.5"
          >
            Browse homes
          </Link>
        </div>
      </section>
    </main>
  );
}
