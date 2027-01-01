// src/app/(site)/page.tsx
// homepage-pack: B
// Home page: outcome-led hero with an address box that opens the free
// valuation, the shared savings calculator, a compact four-step overview,
// what's included, packs, safety, a comparison, a short buyer section,
// common questions and a final call to action.
// Sections alternate between a plain and a tinted background.
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import FeatureBento from "@/components/home/FeatureBento";
import HowItWorks from "@/components/home/HowItWorks";
import BuyerSection from "@/components/home/BuyerSection";
import Band from "@/components/home/Band";
import SavingsCalculator from "@/components/pricing/SavingsCalculator";
import SafetySection from "@/components/home/SafetySection";
import CompareSection from "@/components/home/CompareSection";
import FaqSection from "@/components/home/FaqSection";
import HomePacks from "@/components/home/HomePacks";
import StickyPhoneBar from "@/components/home/StickyPhoneBar";
import { SELLER_FAQS } from "@/components/help/faqs";
import { nzd } from "@/components/pricing/packs";
import { STARTING_PACK, startingPriceSentence } from "@/components/pricing/startingPrice";

export const metadata: Metadata = {
  title: "Sell your home privately in NZ | VendorHub",
  description: `Sell your New Zealand home without an agent. Start with a free valuation. ${startingPriceSentence()}`,
  openGraph: {
    title: "Sell your home privately in NZ | VendorHub",
    description: `Sell your New Zealand home without an agent. ${startingPriceSentence()}`,
    type: "website",
    locale: "en_NZ",
  },
};

const TRUST = ["No sale commission", "Identity checks before offers", "NZ-owned and operated"];

const btnPrimary =
  "inline-flex h-12 items-center justify-center rounded-full bg-sunday-purple px-7 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700";

export default function Page() {
  return (
    <div className="min-h-screen text-slate-900">
      <main>
        {/* ================= HERO ================= */}
        <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-6 pb-12 pt-8 sm:pt-12 lg:grid-cols-2 lg:pb-16">
          <div>
            <p className="text-xs font-bold tracking-widest text-sunday-purple">SELL PRIVATELY IN NZ</p>
            <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">
              Sell your home. <span className="text-sunday-purple">Keep more of its value.</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              VendorHub gives New Zealand homeowners the tools, marketing and support to sell privately, from a
              free valuation to a signed deal, with no sale commission.
            </p>

            {/* Address box: opens the free valuation with the address filled in */}
            <form
              action="/valuation"
              method="get"
              className="mt-8 rounded-[28px] bg-white p-2 shadow-md sm:flex sm:items-center sm:gap-2"
            >
              <label htmlFor="hero-address" className="sr-only">
                Your property address
              </label>
              <input
                id="hero-address"
                name="address"
                type="text"
                autoComplete="street-address"
                placeholder="Enter your address"
                required
                minLength={3}
                className="h-12 w-full min-w-0 rounded-full bg-transparent px-5 text-base text-slate-900 outline-none placeholder:text-slate-400 focus:ring-4 focus:ring-sunday-purple/15"
              />
              <button type="submit" className={btnPrimary + " mt-2 w-full shrink-0 sm:mt-0 sm:w-auto"}>
                Get my free valuation
              </button>
            </form>
            <p className="mt-3 text-sm text-slate-600">
              Free instant estimate {"\u00B7"}{" "}
              <Link href="/pricing" className="font-bold text-sunday-purple hover:underline">
                See pricing
              </Link>{" "}
              {"\u00B7"}{" "}
              <Link href="/pricing/quiz" className="font-bold text-sunday-purple hover:underline">
                Help me choose a pack
              </Link>
            </p>

            {/* Trust strip */}
            <ul className="mt-6 flex flex-wrap gap-2.5" aria-label="Why VendorHub">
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

          <div className="relative pb-10 lg:pb-0">
            <div className="overflow-hidden rounded-[32px] shadow-lg">
              <Image
                src="/images/hero-home.jpg"
                alt="A New Zealand home for sale"
                width={1200}
                height={800}
                className="h-auto w-full object-cover"
                priority
              />
            </div>
            {/* Price card: figures come from packs.ts */}
            <div className="absolute -bottom-2 left-4 w-[270px] rounded-2xl bg-white p-5 shadow-2xl sm:left-6 lg:-bottom-8">
              <p className="text-xs font-bold tracking-widest text-sunday-purple">STARTING PRICE</p>
              <p className="mt-1 text-2xl font-extrabold">From {nzd(STARTING_PACK.upfront)} upfront</p>
              <p className="mt-1 text-sm text-slate-700">
                + {nzd(STARTING_PACK.monthly)}/month while listed. No sale commission.
              </p>
              <p className="mt-1 text-xs text-slate-600">All prices include GST.</p>
            </div>
          </div>
        </section>

        {/* ================= SAVINGS (shared with the pricing page) ================= */}
        {/* The calculator has its own top margin for the pricing page; trimmed here. */}
        <div className="mx-auto max-w-7xl px-6 pb-12 sm:pb-14 [&>section]:mt-0">
          <SavingsCalculator />
        </div>

        {/* ================= SECTIONS (plain and tinted, alternating) ================= */}
        <HowItWorks tone="tint" />
        <FeatureBento tone="plain" />
        <HomePacks tone="tint" />
        <SafetySection tone="plain" />
        <CompareSection tone="tint" />
        <BuyerSection tone="plain" />
        <FaqSection items={SELLER_FAQS.slice(0, 6)} tone="tint" />

        {/* ================= FINAL CALL TO ACTION ================= */}
        <Band>
          <div className="rounded-[32px] bg-sunday-purple px-6 py-12 text-center text-white shadow-xl sm:py-14">
            <h2 className="text-3xl sm:text-4xl">
              Ready to keep <span className="text-sunday-peach">more of your sale price?</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-white/85">
              Start with a free valuation. When you&apos;re ready, choose your pack and create your listing.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/valuation"
                className="inline-flex h-12 items-center justify-center rounded-full bg-white px-7 text-sm font-bold text-sunday-purple transition hover:-translate-y-0.5"
              >
                Get my free valuation
              </Link>
              <Link
                href="/pricing#packs"
                className="inline-flex h-12 items-center justify-center rounded-full border border-white/40 px-7 text-sm font-bold text-white transition hover:bg-white/10"
              >
                Start my sale
              </Link>
            </div>
            <p className="mt-6 text-xs text-white/75">No sale commission {"\u00B7"} All prices include GST</p>
          </div>
        </Band>
      </main>

      <StickyPhoneBar />
    </div>
  );
}
