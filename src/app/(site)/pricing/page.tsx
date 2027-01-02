// src/app/(site)/pricing/page.tsx
import type { Metadata } from "next";
import Link from "next/link";
import AddOns from "@/components/pricing/AddOns";
import WhatYouPay from "@/components/pricing/WhatYouPay";
import SavingsCalculator from "@/components/pricing/SavingsCalculator";
import { COMPARE_GROUPS, PACKS, nzd, type Pack } from "@/components/pricing/packs";
import { firstPayment } from "@/components/pricing/firstPayment";

export const metadata: Metadata = {
  title: "Pricing | VendorHub",
  description:
    "Sell your home privately with VendorHub. An upfront fee, a monthly listing fee while you're listed, and no sales commission. All prices include GST.",
};

const PROMISES = ["No sales commission. Never a percentage", "No payment until you submit your listing", "All prices include GST"];

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-20">
      {/* ================= INTRO ================= */}
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">PRICING</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">Choose how much help you want</h1>
        <p className="mt-4 text-lg text-slate-600">
          An upfront fee, a monthly listing fee while you&apos;re listed, and no sales commission. All prices include GST.
        </p>
      </div>

      {/* ================= PACKS ================= */}
      <div id="packs" className="mt-16 grid scroll-mt-24 grid-cols-1 items-stretch gap-6 lg:grid-cols-3">
        {PACKS.map((p) => (
          <PackCard key={p.id} pack={p} />
        ))}
      </div>

      <p className="mt-10 text-center text-slate-600">
        Not sure which pack to choose?{" "}
        <Link href="/pricing/quiz" className="font-bold text-sunday-purple hover:underline">
          Help me choose
        </Link>
      </p>

      <ul className="mt-14 flex flex-wrap justify-center gap-3">
        {PROMISES.map((t) => (
          <li
            key={t}
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 shadow-sm"
          >
            <span
              aria-hidden="true"
              className="flex h-5 w-5 items-center justify-center rounded-full bg-sunday-mint text-xs font-bold text-emerald-700"
            >
              ✓
            </span>
            {t}
          </li>
        ))}
      </ul>

      <p className="mx-auto mt-6 max-w-2xl text-center text-sm text-slate-600">
          All prices include GST. Your first payment is the upfront fee plus your first month, taken when you submit your listing. Creating your account and preparing your listing is free. Legal fees, fees charged by other websites, advertising spend and optional services are extra and not included.
        </p>

        {/* ================= COMPARE ================= */}
      <WhatYouPay />
      <CompareTable />

      {/* ================= ADD-ONS ================= */}
      <AddOns />

      {/* ================= SAVINGS NOTE ================= */}
      <SavingsCalculator />
    </main>
  );
}

function PackCard({ pack }: { pack: Pack }) {
  const f = !!pack.featured;
  const muted = f ? "text-white/80" : "text-slate-600";

  return (
    <section
      aria-labelledby={"pack-" + pack.id}
      className={
        "relative flex flex-col rounded-[28px] p-6 sm:p-8 transition duration-300 " +
        (f
          ? "bg-sunday-purple text-white shadow-xl lg:-my-5 lg:py-12"
          : "bg-white shadow-md hover:-translate-y-1 hover:shadow-lg")
      }
    >
      {f && (
        <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-sunday-peach px-4 py-1 text-xs font-bold text-sunday-ink shadow-sm">
          Recommended
        </span>
      )}

      <p className={"text-xs font-bold tracking-widest " + (f ? "text-blue-100" : "text-sunday-purple")}>
        {pack.tag.toUpperCase()}
      </p>
      <h2 id={"pack-" + pack.id} className="mt-2 text-2xl">
        {pack.name} Pack
      </h2>
      <p className={"mt-2 text-sm " + muted}>{pack.summary}</p>

      <div className="mt-6 flex flex-wrap items-end gap-x-2">
        <span className="text-4xl font-extrabold tracking-tight sm:text-5xl">{nzd(pack.upfront)}</span>
        <span className={"pb-1.5 text-sm font-semibold " + muted}>upfront</span>
      </div>
      <p className={"mt-1 text-sm " + muted}>+ {nzd(pack.monthly)}/month while listed</p>
        <p className={"mt-1 text-xs font-semibold " + muted}>First payment {nzd(firstPayment(pack))} incl. GST</p>

      {/* How much VendorHub helps, shown as 1–3 filled bars */}
      <div className={"mt-6 rounded-2xl px-4 py-3 " + (f ? "bg-white/10" : "bg-slate-50")}>
        <div className="flex items-center justify-between text-xs font-bold">
          <span className={muted}>How much we help</span>
          <span>{pack.helpLabel}</span>
        </div>
        <div aria-hidden="true" className="mt-2 grid grid-cols-3 gap-1.5">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={
                "h-2 rounded-full " +
                (n <= pack.help ? (f ? "bg-sunday-peach" : "bg-sunday-purple") : f ? "bg-white/20" : "bg-slate-200")
              }
            />
          ))}
        </div>
      </div>

      <Link
        href={"/auth/sign-up?pack=" + pack.id}
        className={
          "mt-6 block rounded-full px-6 py-3.5 text-center text-sm font-bold transition hover:-translate-y-0.5 " +
          (f
            ? "bg-white text-sunday-purple shadow-md"
            : "border border-slate-200 bg-white text-slate-900 hover:border-sunday-purple hover:text-sunday-purple")
        }
      >
        Choose {pack.name}
      </Link>

      <div className={"mt-8 flex-1 border-t pt-6 " + (f ? "border-white/20" : "border-slate-200")}>
        {pack.includesFrom && (
          <p className={"mb-3 text-sm font-bold " + (f ? "text-white" : "text-slate-900")}>{pack.includesFrom}</p>
        )}
        <ul className="space-y-3">
          {pack.features.map((item) => (
            <li key={item} className="flex gap-3 text-sm">
              <Tick light={f} />
              <span className={f ? "text-white/90" : "text-slate-700"}>{item}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Tick({ light = false }: { light?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={
        "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold " +
        (light ? "bg-white/20 text-white" : "bg-blue-50 text-sunday-purple")
      }
    >
      ✓
    </span>
  );
}

function CompareTable() {
  return (
    <details id="compare" className="group mt-14 scroll-mt-24 rounded-[28px] bg-white shadow-md">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-[28px] px-6 py-5 transition hover:bg-slate-50 sm:px-8 [&::-webkit-details-marker]:hidden">
        <span>
          <span className="block text-lg font-bold text-slate-900">Compare all features</span>
          <span className="block text-sm text-slate-600">See exactly what&apos;s in each pack.</span>
        </span>
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-sunday-purple transition group-open:rotate-180"
        >
          ▾
        </span>
      </summary>

      <div className="relative overflow-x-auto px-3 pb-6 sm:px-6">
        <table className="w-full min-w-[34rem] text-sm">
          <thead>
            <tr>
              <th scope="col" className="w-1/2 px-3 py-3 text-left">
                <span className="sr-only">Feature</span>
              </th>
              {PACKS.map((p) => (
                <th
                  key={p.id}
                  scope="col"
                  className={
                    "px-3 py-3 text-center font-extrabold " +
                    (p.featured ? "rounded-t-2xl bg-blue-50 text-sunday-purple" : "text-slate-900")
                  }
                >
                  {p.name}
                  <span className="block text-xs font-semibold text-slate-500">{nzd(p.upfront)} + {nzd(p.monthly)}/mo</span>
                </th>
              ))}
            </tr>
          </thead>
          {COMPARE_GROUPS.map((g) => (
            <tbody key={g.title}>
              <tr>
                <th
                  colSpan={4}
                  scope="colgroup"
                  className="px-3 pb-2 pt-6 text-left text-xs font-bold tracking-widest text-slate-500"
                >
                  {g.title.toUpperCase()}
                </th>
              </tr>
              {g.rows.map((r) => (
                <tr key={r.label} className="border-t border-slate-100">
                  <th scope="row" className="px-3 py-3 text-left font-semibold text-slate-700">
                    {r.label}
                  </th>
                  {r.packs.map((on, i) => (
                    <td key={PACKS[i].id} className={"px-3 py-3 text-center " + (PACKS[i].featured ? "bg-blue-50" : "")}>
                      {on ? (
                        <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-sunday-purple text-xs font-bold text-white">
                          ✓<span className="sr-only">Included</span>
                        </span>
                      ) : (
                        <span className="text-slate-300">
                          –<span className="sr-only">Not included</span>
                        </span>
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </details>
  );
}
