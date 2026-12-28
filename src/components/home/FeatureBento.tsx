// src/components/home/FeatureBento.tsx
// "What is VendorHub?" section of the landing page.
// Four cards of different widths (a "bento" layout), each with a small mock-up of the feature.
// Plain markup only, so there are no extra image files and it stays sharp on every screen.
//
// Savings figures are worked out from lib/valuation/agentFees (lowest common agent fee
// structure, incl. GST) and the featured pack in packs.ts, so they always match the
// savings calculator. Nothing is typed in by hand.

import { PACKS, nzd, packTotal } from "@/components/pricing/packs";
import { agentFeeBreakdown, describeStructure } from "@/lib/valuation/agentFees";

const tiny = "text-xs font-bold tracking-widest text-slate-500";
const card =
  "rounded-[28px] bg-white p-7 shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-8";

// ---- Savings figures (same rules as the calculator) ----
const MONTHS = 2;
const EXAMPLE_PRICE = 1_200_000;
const BADGE_LOW_PRICE = 500_000;
const BADGE_HIGH_PRICE = 1_500_000;

const PRO = PACKS.find((p) => p.featured) ?? PACKS[0];
const PRO_TOTAL = packTotal(PRO, MONTHS);

function keepAtLeast(price: number): number {
  return Math.max(0, agentFeeBreakdown(price).total - PRO_TOTAL);
}

/** Rounds DOWN to whole thousands so an "at least" figure is never overstated. */
function thousands(n: number): string {
  return `$${Math.floor(n / 1_000)}k`;
}

function shortPrice(n: number): string {
  return n >= 1_000_000 ? `$${(n / 1_000_000).toString()}m` : `$${Math.round(n / 1_000)}k`;
}

export default function FeatureBento() {
  return (
    <section id="features" className="mx-auto max-w-7xl scroll-mt-24 px-6 pt-32">
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">THE TOOLKIT</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">What is VendorHub?</h2>
        <p className="mt-3 text-lg text-slate-600">
          A seller-first toolkit built to remove agent overhead without removing structure or discipline.
        </p>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {/* 1. Savings (wide) */}
        <article className={card + " lg:col-span-2 lg:grid lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-10"}>
          <div>
            <IconTile tone="bg-sunday-mint text-emerald-700">
              <path d="M12 3v18" />
              <path d="M16.5 7.5C16.5 6 14.5 5 12 5S7.5 6 7.5 8c0 4.5 9 2.5 9 7 0 2-2 3-4.5 3s-4.5-1-4.5-2.5" />
            </IconTile>
            <h3 className="mt-5 text-xl font-bold">Keep more of your sale price</h3>
            <p className="mt-2 text-slate-600">
              Swap agent commission for one fixed pack price. You&apos;ll know exactly what you&apos;ll pay before you
              start.
            </p>
            <div className="mt-5 inline-block rounded-2xl bg-sunday-mint px-5 py-3">
              <p className="text-xs font-bold tracking-widest text-emerald-800">YOU COULD KEEP AT LEAST</p>
              <p className="text-2xl font-extrabold text-slate-900">
                {thousands(keepAtLeast(BADGE_LOW_PRICE))}
                {"\u2013"}
                {thousands(keepAtLeast(BADGE_HIGH_PRICE))}
              </p>
              <p className="text-xs text-slate-600">
                With the {PRO.name} Pack, on sales from {shortPrice(BADGE_LOW_PRICE)} to {shortPrice(BADGE_HIGH_PRICE)}
              </p>
            </div>
          </div>
          <SavingsVisual />
        </article>

        {/* 2. Transparency */}
        <article className={card}>
          <IconTile tone="bg-blue-50 text-sunday-purple">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </IconTile>
          <h3 className="mt-5 text-xl font-bold">Complete transparency</h3>
          <p className="mt-2 text-slate-600">
            Real time tracking of leads, views and pricing data at your fingertips.
          </p>
          <TransparencyVisual />
        </article>

        {/* 3. DIY control (purple) */}
        <article
          className={
            "rounded-[28px] bg-sunday-purple p-7 text-white shadow-xl transition duration-300 hover:-translate-y-1 sm:p-8"
          }
        >
          <IconTile tone="bg-white/15 text-white">
            <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
            <circle cx="15" cy="7" r="2" />
            <circle cx="9" cy="17" r="2" />
          </IconTile>
          <h3 className="mt-5 text-xl font-bold">Total DIY control</h3>
          <p className="mt-2 text-white/85">
            You control price, timing, open homes, and negotiation without relying on Real Estate agents.
          </p>
          <ControlVisual />
        </article>

        {/* 4. Automation (wide) */}
        <article className={card + " lg:col-span-2 lg:grid lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-10"}>
          <div>
            <IconTile tone="bg-sunday-peach-soft text-orange-600">
              <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />
            </IconTile>
            <h3 className="mt-5 text-xl font-bold">Automated intelligence</h3>
            <p className="mt-2 text-slate-600">
              Auto-replies, reminders, and prompts keep buyers moving. Receive offers from buyers, counter offers, and
              close deals with our secure, encrypted platform.
            </p>
          </div>
          <AutomationVisual />
        </article>
      </div>
    </section>
  );
}

/* ---------- small pieces ---------- */

function IconTile({ tone, children }: { tone: string; children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className={"flex h-12 w-12 items-center justify-center rounded-2xl " + tone}>
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {children}
      </svg>
    </span>
  );
}

// The visuals are decorative: the text beside them already says everything, so screen readers skip them.

function SavingsVisual() {
  const working = agentFeeBreakdown(EXAMPLE_PRICE);
  const fee = working.total;
  const keep = Math.max(0, fee - PRO_TOTAL);
  const proWidth = Math.max(3, Math.round((PRO_TOTAL / Math.max(fee, 1)) * 100)) + "%";

  return (
    <div aria-hidden="true" className="mt-6 rounded-2xl bg-slate-50 p-5 lg:mt-0">
      <p className={tiny}>ON A {shortPrice(EXAMPLE_PRICE).toUpperCase()} SALE</p>
      <div className="mt-4 space-y-4">
        <div>
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-slate-600">Typical agent fees (incl. GST)</span>
            <span className="font-bold text-slate-900">{nzd(fee)}</span>
          </div>
          <div className="mt-1.5 h-3 rounded-full bg-slate-200">
            <div className="h-3 w-full rounded-full bg-sunday-peach" />
          </div>
          <p className="mt-1 text-xs text-slate-500">{describeStructure(working.structure)}</p>
        </div>
        <div>
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-slate-600">
              VendorHub {PRO.name} ({MONTHS} months)
            </span>
            <span className="font-bold text-slate-900">{nzd(PRO_TOTAL)}</span>
          </div>
          <div className="mt-1.5 h-3 rounded-full bg-slate-200">
            <div className="h-3 min-w-3 rounded-full bg-sunday-purple" style={{ width: proWidth }} />
          </div>
        </div>
      </div>
      <p className="mt-5 rounded-xl bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800">
        You keep at least {nzd(keep)}
      </p>
    </div>
  );
}

function TransparencyVisual() {
  const bars = [30, 45, 38, 60, 52, 78, 100];
  return (
    <div aria-hidden="true" className="mt-6 rounded-2xl bg-slate-50 p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className={tiny}>LISTING VIEWS</p>
          <p className="mt-0.5 text-2xl font-extrabold text-slate-900">1,284</p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">{"\u25B2"} 18%</span>
      </div>
      <div className="mt-3 flex h-16 items-end gap-1.5">
        {bars.map((h, i) => (
          <div
            key={i}
            style={{ height: h + "%" }}
            className={"flex-1 rounded-t-md " + (i === bars.length - 1 ? "bg-sunday-purple" : "bg-blue-200")}
          />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-white px-3 py-2">
          <p className="text-slate-500">Enquiries</p>
          <p className="font-bold text-slate-900">12</p>
        </div>
        <div className="rounded-xl bg-white px-3 py-2">
          <p className="text-slate-500">Saved</p>
          <p className="font-bold text-slate-900">37</p>
        </div>
      </div>
    </div>
  );
}

function ControlVisual() {
  const rows = [
    { label: "Asking price", value: "$1,895,000" },
    { label: "Open home", value: "Sat 11:00 am" },
  ];
  return (
    <ul aria-hidden="true" className="mt-6 space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="flex items-center justify-between rounded-xl bg-white/15 px-4 py-3 text-sm">
          <span className="text-white/80">{r.label}</span>
          <span className="font-bold">{r.value}</span>
        </li>
      ))}
      <li className="flex items-center justify-between rounded-xl bg-white/15 px-4 py-3 text-sm">
        <span className="text-white/80">Accepting offers</span>
        <span className="flex items-center gap-2 font-bold">
          On
          <span className="relative inline-flex h-5 w-9 items-center rounded-full bg-sunday-peach">
            <span className="absolute right-0.5 h-4 w-4 rounded-full bg-white shadow" />
          </span>
        </span>
      </li>
    </ul>
  );
}

function AutomationVisual() {
  return (
    <div aria-hidden="true" className="mt-6 space-y-2.5 rounded-2xl bg-slate-50 p-4 lg:mt-0">
      <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-sm text-slate-800 shadow-sm">
        Is the LIM available?
      </div>
      <div className="ml-auto max-w-[85%]">
        <p className="mb-1 text-right text-xs font-bold text-slate-500">Auto-reply</p>
        <div className="rounded-2xl rounded-br-md bg-sunday-purple px-4 py-2.5 text-sm text-white shadow-sm">
          Yes, it&apos;s on its way. The open home is Saturday at 11 am.
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl bg-sunday-butter px-4 py-2.5 text-xs font-semibold text-slate-800">
        <span>Reminder sent: open home tomorrow</span>
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 font-bold text-slate-600">Auto</span>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl bg-sunday-mint px-4 py-2.5 text-sm">
        <span className="font-bold text-emerald-900">Offer received: $1,820,000</span>
        <span className="shrink-0 rounded-full bg-sunday-peach px-2.5 py-0.5 text-xs font-bold text-sunday-ink">New</span>
      </div>
    </div>
  );
}
