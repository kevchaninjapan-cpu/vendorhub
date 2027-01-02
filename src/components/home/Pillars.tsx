// src/components/home/Pillars.tsx
// The four reasons to choose VendorHub. Plain cards, no mock-ups.
// The wording lives in src/lib/brand/pillars.ts, and pillar 3 follows the switch in src/lib/brand/gates.ts.
import Link from "next/link";
import { getPillars, PILLAR_SMALL_PRINT } from "@/lib/brand/pillars";
import Band, { type BandTone } from "./Band";

export default function Pillars({ tone = "plain" }: { tone?: BandTone }) {
  const pillars = getPillars();
  return (
    <Band id="why-vendorhub" tone={tone}>
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">WHY VENDORHUB</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">Private selling, made simple.</h2>
        <p className="mt-3 text-lg text-slate-600">
          Clear guidance, direct dealings with buyers, a view of what is working, and a fixed fee.
        </p>
      </div>

      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {pillars.map((p) => (
          <li key={p.n} className="rounded-[28px] bg-white p-6 shadow-md sm:p-7">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sunday-purple text-base font-extrabold text-white">
              {p.n}
            </span>
            <h3 className="mt-4 text-lg font-bold">{p.title}</h3>
            <p className="mt-1 font-semibold text-slate-900">{p.promise}</p>
            <ul className="mt-4 space-y-2 text-sm">
              {p.points.map((pt) => (
                <li key={pt} className="flex gap-2 text-slate-700">
                  <span aria-hidden="true" className="text-emerald-600">
                    {"\u2713"}
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>

      <p className="mt-5 text-xs text-slate-600">{PILLAR_SMALL_PRINT}</p>
      <p className="mt-4">
        <Link href="/pricing" className="text-sm font-bold text-sunday-purple hover:underline">
          See pricing {"\u2192"}
        </Link>
      </p>
    </Band>
  );
}
