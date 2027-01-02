// src/components/pricing/WhatYouPay.tsx
// "What you pay, and what you don't", then four example sale prices next to each pack.
// Shown on the pricing page and on the home page. The figures come from workedExample.ts.
// It is an example of what agent commission can cost. It is not a quote, and not a promise of what anyone will save.
import Link from "next/link";
import Band, { type BandTone } from "@/components/home/Band";
import { nzd } from "./packs";
import { WORKED_MONTHS, assumptionsText, workedExample } from "./workedExample";

// "Advertising on other sites" does not name any site. Naming platforms waits for the lawyer review (VH-043).
const PAY: { who: string; what: string }[] = [
  {
    who: "Paid to VendorHub",
    what: "Your pack's upfront fee, and its monthly fee while you're listed. Optional services are priced and confirmed before you pay.",
  },
  { who: "Not charged by VendorHub", what: "A sales commission, or any percentage of your sale price." },
  {
    who: "Extra and not included",
    what: "Your lawyer or conveyancer. LIMs and reports from councils and inspectors. Advertising on other sites. Photography, unless you choose a VendorHub optional service.",
  },
];

function Body() {
  const rows = workedExample();
  const packNames = rows[0]?.packs ?? [];
  return (
    <>
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">WHAT YOU PAY</p>
        <h2 id="what-you-pay-heading" className="mt-2 text-3xl sm:text-4xl">
          What you pay, and what you don&apos;t
        </h2>
        <p className="mt-3 text-lg text-slate-600">
          A fixed upfront fee and a monthly fee while you are listed. Never a percentage of your sale price. Creating your account and preparing
          your listing is free.
        </p>
      </div>

      <ul className="mt-8 grid gap-4 md:grid-cols-3">
        {PAY.map((p) => (
          <li key={p.who} className="rounded-[28px] bg-white p-6 shadow-md">
            <h3 className="text-lg font-bold">{p.who}</h3>
            <p className="mt-2 text-sm text-slate-700">{p.what}</p>
          </li>
        ))}
      </ul>

      <div className="mt-10 max-w-2xl">
        <h3 className="text-2xl font-bold">What agent commission can cost, next to our fees</h3>
        <p className="mt-2 text-slate-600">
          Agent commission is not set by law and is negotiable. These are examples from published New Zealand structures. They are not quotes, and
          not a promise of what you will save.
        </p>
      </div>

      <div className="mt-6 overflow-x-auto rounded-[28px] bg-white p-2 shadow-md sm:p-4">
        <table className="w-full min-w-[40rem] text-sm">
          <caption className="sr-only">Example agent commission for four sale prices, next to the cost of each VendorHub pack</caption>
          <thead>
            <tr className="text-xs font-bold tracking-wide text-slate-600">
              <th scope="col" className="px-3 py-3 text-left">
                Sale price
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                Example agent commission, before GST
              </th>
              <th scope="col" className="px-3 py-3 text-right">
                With 15% GST added
              </th>
              {packNames.map((p) => (
                <th key={p.id} scope="col" className="px-3 py-3 text-right">
                  {p.name}, {WORKED_MONTHS} months
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.price} className="border-t border-slate-100">
                <th scope="row" className="px-3 py-3 text-left font-extrabold text-slate-900">
                  {nzd(r.price)}
                </th>
                <td className="px-3 py-3 text-right font-semibold text-slate-800">
                  {nzd(r.low)} to {nzd(r.high)}
                </td>
                <td className="px-3 py-3 text-right text-slate-600">
                  {nzd(r.lowInclGst)} to {nzd(r.highInclGst)}
                </td>
                {r.packs.map((p) => (
                  <td key={p.id} className="px-3 py-3 text-right font-semibold text-sunday-purple">
                    {nzd(p.total)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="mt-4 max-w-4xl text-xs text-slate-600">{assumptionsText()}</p>
      <p className="mt-4">
        <Link href="/pricing#savings" className="text-sm font-bold text-sunday-purple hover:underline">
          Try your own sale price {"\u2192"}
        </Link>
      </p>
    </>
  );
}

/** as="section" for the pricing page, as="band" for the home page (which alternates plain and tinted sections). */
export default function WhatYouPay({ as = "section", tone = "plain" }: { as?: "section" | "band"; tone?: BandTone }) {
  if (as === "band") {
    return (
      <Band id="what-you-pay" tone={tone}>
        <Body />
      </Band>
    );
  }
  return (
    <section id="what-you-pay" aria-labelledby="what-you-pay-heading" className="mt-20 scroll-mt-24">
      <Body />
    </section>
  );
}
