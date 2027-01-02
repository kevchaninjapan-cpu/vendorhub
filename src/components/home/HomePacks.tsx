// src/components/home/HomePacks.tsx
// Pack cards on the home page. Prices and features come from packs.ts.
// On phones the featured (Pro) pack is shown first.
import Link from "next/link";
import { PACKS, nzd } from "@/components/pricing/packs";
import { firstPayment } from "@/components/pricing/firstPayment";
import Band, { type BandTone } from "./Band";

export default function HomePacks({ tone = "plain" }: { tone?: BandTone }) {
  return (
    <Band id="home-packs" tone={tone}>
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">PACKS</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">Choose how much help you want</h2>
        <p className="mt-3 text-slate-600">One upfront fee, a monthly fee while listed, and no sales commission.</p>
        <p className="mt-5">
          <Link
            href="/pricing/quiz"
            className="inline-flex h-11 items-center justify-center rounded-full border border-sunday-purple bg-white px-6 text-sm font-bold text-sunday-purple transition hover:-translate-y-0.5 hover:bg-blue-50"
          >
            Help me choose a pack
          </Link>
          <span className="mt-2 block text-xs text-slate-600">Five short questions. Takes about a minute.</span>
        </p>
      </div>

      <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-3">
        {PACKS.map((p) => {
          const f = !!p.featured;
          return (
            <article
              key={p.id}
              className={
                "relative flex flex-col rounded-[28px] p-7 shadow-md sm:p-8 " +
                (f ? "order-first bg-sunday-purple text-white shadow-xl lg:order-none" : "bg-white")
              }
            >
              {f && (
                <span className="absolute -top-3 left-7 rounded-full bg-sunday-peach px-3 py-1 text-xs font-bold text-sunday-ink">
                  Recommended
                </span>
              )}
              <p className={"text-xs font-bold tracking-widest " + (f ? "text-white/80" : "text-sunday-purple")}>
                {p.tag.toUpperCase()}
              </p>
              <h3 className="mt-2 text-2xl font-extrabold">{p.name}</h3>
              <p className="mt-4">
                <span className="text-4xl font-extrabold tracking-tight">{nzd(p.upfront)}</span>
                <span className={"ml-1 text-sm " + (f ? "text-white/80" : "text-slate-600")}>
                  + {nzd(p.monthly)}/month while listed
                </span>
              </p>
              <p className={"mt-1 text-xs font-semibold " + (f ? "text-white/80" : "text-slate-500")}>First payment {nzd(firstPayment(p))} incl. GST</p>
                <p className={"mt-3 text-sm " + (f ? "text-white/85" : "text-slate-600")}>{p.summary}</p>
              <ul className="mt-5 flex-1 space-y-2 text-sm">
                {p.includesFrom && (
                  <li className={"font-bold " + (f ? "text-white" : "text-slate-900")}>{p.includesFrom}</li>
                )}
                {p.features.slice(0, 4).map((feat) => (
                  <li key={feat} className="flex gap-2">
                    <span aria-hidden="true" className={f ? "text-sunday-peach" : "text-emerald-600"}>
                      {"\u2713"}
                    </span>
                    <span className={f ? "text-white/90" : "text-slate-700"}>{feat}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={`/auth/sign-up?pack=${p.id}`}
                className={
                  "mt-7 inline-flex h-12 items-center justify-center rounded-full px-6 text-sm font-bold transition hover:-translate-y-0.5 " +
                  (f
                    ? "bg-white text-sunday-purple shadow-md"
                    : "border border-slate-200 bg-white text-slate-900 hover:border-sunday-purple hover:text-sunday-purple")
                }
              >
                Choose {p.name}
              </Link>
            </article>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col items-center gap-2 text-center text-sm text-slate-600">
        <p>All prices include GST. Your first payment is the upfront fee plus the first month. Nothing to pay until you list.</p>
        <p>
          <Link href="/pricing#packs" className="font-bold text-sunday-purple hover:underline">
            Compare all features
          </Link>
        </p>
      </div>
    </Band>
  );
}
