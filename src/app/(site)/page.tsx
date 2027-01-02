// src/app/(site)/page.tsx
// homepage-pack: C
// Home page: outcome-led hero with an address box that opens the free
// valuation, the shared savings calculator, a compact four-step overview,
// the four reasons to choose VendorHub, what's included, packs, safety, a comparison, a short buyer section,
// common questions and a final call to action.
// Sections alternate between a plain and a tinted background.
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import FeatureBento from "@/components/home/FeatureBento";
import HowItWorks from "@/components/home/HowItWorks";
import Pillars from "@/components/home/Pillars";
import WhatYouPay from "@/components/pricing/WhatYouPay";
import BuyerSection from "@/components/home/BuyerSection";
import Band from "@/components/home/Band";
import HeroAddressSearch from "@/components/home/HeroAddressSearch";
import SavingsCalculator from "@/components/pricing/SavingsCalculator";
import SafetySection from "@/components/home/SafetySection";
import CompareSection from "@/components/home/CompareSection";
import FaqSection from "@/components/home/FaqSection";
import HomePacks from "@/components/home/HomePacks";
import StickyPhoneBar from "@/components/home/StickyPhoneBar";
import { SELLER_FAQS } from "@/components/help/faqs";
import { nzd } from "@/components/pricing/packs";
import { STARTING_PACK, startingPriceSentence, startingPriceText } from "@/components/pricing/startingPrice";

export const metadata: Metadata = {
  title: "Sell your home privately in NZ | VendorHub",
  description: `Sell your home privately in NZ with guidance at every step. A fixed fee, never a percentage. ${startingPriceSentence()}`,
  openGraph: {
    title: "Sell your home privately in NZ | VendorHub",
    description: `Sell your home privately in NZ with guidance at every step. A fixed fee, never a percentage. ${startingPriceSentence()}`,
    type: "website",
    locale: "en_NZ",
  },
};

// "NZ-owned and operated" is approved, but only once it is true. Before launch the company must be registered on
// the New Zealand Companies Office, and owned and run by New Zealand citizens and tax residents as described.
// Recheck the claim if ownership or where the business is run ever changes.
const TRUST = ["No sales commission", "Identity checks before offers", "NZ-owned and operated"];

export default function Page() {
  return (
    <div className="min-h-screen text-slate-900">
      <main>
        {/* ================= HERO ================= */}
        <section className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-6 pb-12 pt-8 sm:pt-12 lg:grid-cols-2 lg:pb-16">
          <div>
            <p className="text-xs font-bold tracking-widest text-sunday-purple">SELL PRIVATELY IN NZ</p>
            <h1 className="mt-3 text-4xl leading-tight sm:text-5xl">
              Keep the commission. <span className="text-sunday-purple">We&apos;ll show you how.</span>
            </h1>
            <p className="mt-3 text-lg font-bold text-slate-900">
              One property. Every marketing channel. One place to manage your sale.
            </p>
            <p className="mt-4 max-w-xl text-lg text-slate-600">
              Sell privately with clear guidance from listing to settlement. A fixed fee, never a percentage of your sale
              price.
            </p>
            {/* The price line is part of the claim above it. Never show "Keep the commission" without it. */}
            <p className="mt-3 max-w-xl text-sm font-semibold text-slate-800">
              No sales commission. Never a percentage. {startingPriceText()}. GST included. Legal fees, optional services and
              advertising on other sites are extra and not included.
            </p>

            {/* Address box: suggests addresses, then opens the free valuation with the address filled in */}
            <HeroAddressSearch />
            <p className="mt-3 text-sm text-slate-600">
              Free instant estimate {"\u00B7"}{" "}
              <Link href="/pricing" className="font-bold text-sunday-purple hover:underline">
                See pricing
              </Link>{" "}
              {"\u00B7"}{" "}
              <Link href="/pricing/quiz" className="font-bold text-sunday-purple hover:underline">
                Help me choose a pack
              </Link>{" "}
              {"\u00B7"}{" "}
              <Link href="/buy" className="font-bold text-sunday-purple hover:underline">
                Looking to buy? Browse homes for sale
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
                + {nzd(STARTING_PACK.monthly)}/month while listed. No sales commission.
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
        <Pillars tone="plain" />
        <FeatureBento tone="tint" />
        <WhatYouPay as="band" tone="plain" />
        <HomePacks tone="tint" />
        <SafetySection tone="plain" />
        <CompareSection tone="tint" />
        <BuyerSection tone="plain" />
        <FaqSection items={SELLER_FAQS.slice(0, 6)} tone="tint" />

        {/* ================= FINAL CALL TO ACTION ================= */}
        <Band>
          <div className="rounded-[32px] bg-sunday-purple px-6 py-12 text-center text-white shadow-xl sm:py-14">
            <h2 className="text-3xl sm:text-4xl">
              Ready to <span className="text-sunday-peach">sell your way?</span>
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-white/85">
              Start with a free estimate of what your home is worth. When you&apos;re ready, choose your pack and create
              your listing.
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
            <p className="mt-6 text-xs text-white/75">
              No sales commission {"\u00B7"} Never a percentage {"\u00B7"} All prices include GST
            </p>
          </div>
        </Band>
      </main>

      <StickyPhoneBar />
    </div>
  );
}
