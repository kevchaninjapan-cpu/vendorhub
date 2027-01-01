// src/components/home/FeatureBento.tsx
// "What is VendorHub?" section of the landing page.
// Six cards of different widths (a "bento" layout), each with a small mock-up of the feature.
// Plain markup only, so there are no extra image files and it stays sharp on every screen.
//
// Savings figures are worked out from lib/valuation/agentFees (lowest common agent fee
// structure, incl. GST) and the featured pack in packs.ts, so they always match the
// savings calculator. Nothing is typed in by hand.
//
// Mock-ups that show made-up numbers or names are labelled "Example preview".
import { PACKS, nzd, packTotal } from "@/components/pricing/packs";
import { agentFeeBreakdown, describeStructure } from "@/lib/valuation/agentFees";

const tiny = "text-xs font-bold tracking-widest text-slate-500";
const card =
  "rounded-[28px] bg-white p-7 shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-8";
const wide = " lg:col-span-2 lg:grid lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-10";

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
        <p className="text-xs font-bold tracking-widest text-sunday-purple">WHAT&apos;S INCLUDED</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">Everything you need to sell without an agent</h2>
        <p className="mt-3 text-lg text-slate-600">
          The tools, reach and structure an agent would give you, without the commission.
        </p>
      </div>

      <div className="mt-12 grid gap-6 lg:grid-cols-3">
        {/* 1. Savings (wide) */}
        <article className={card + wide}>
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

        {/* 2. Insights */}
        <article className={card}>
          <IconTile tone="bg-blue-50 text-sunday-purple">
            <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
          </IconTile>
          <h3 className="mt-5 text-xl font-bold">See what&apos;s working</h3>
          <p className="mt-2 text-slate-600">
            Track views, enquiries and saves as they happen, so you know when to adjust your price or photos.
          </p>
          <TransparencyVisual />
        </article>

        {/* 3. Control (purple) */}
        <article className="rounded-[28px] bg-sunday-purple p-7 text-white shadow-xl transition duration-300 hover:-translate-y-1 sm:p-8">
          <IconTile tone="bg-white/15 text-white">
            <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
            <circle cx="15" cy="7" r="2" />
            <circle cx="9" cy="17" r="2" />
          </IconTile>
          <h3 className="mt-5 text-xl font-bold">You&apos;re in control</h3>
          <p className="mt-2 text-white/85">
            You set the price, the open home times and the pace of negotiation. Nobody sells your home but you.
          </p>
          <ControlVisual />
        </article>

        {/* 4. Automation (wide) */}
        <article className={card + wide}>
          <div>
            <IconTile tone="bg-sunday-peach-soft text-orange-600">
              <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />
            </IconTile>
            <h3 className="mt-5 text-xl font-bold">Never miss a buyer</h3>
            <p className="mt-2 text-slate-600">
              Auto-replies, reminders and follow-ups keep buyers moving while you get on with life. Receive, counter
              and accept offers on one clear timeline.
            </p>
          </div>
          <AutomationVisual />
        </article>

        {/* 5. Listing (wide) */}
        <article className={card + wide}>
          <div>
            <IconTile tone="bg-sunday-butter text-slate-800">
              <path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1v-9z" />
            </IconTile>
            <h3 className="mt-5 text-xl font-bold">A listing that looks the part</h3>
            <p className="mt-2 text-slate-600">
              Our guided wizard helps you write a great listing and add photos. You get your own property web page,
              ready to share on Facebook, WhatsApp and more.
            </p>
          </div>
          <ListingVisual />
        </article>

        {/* 6. Documents */}
        <article className={card}>
          <IconTile tone="bg-sunday-mint text-emerald-700">
            <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3zm-3 9 2 2 4-4" />
          </IconTile>
          <h3 className="mt-5 text-xl font-bold">Serious buyers, ready to move</h3>
          <p className="mt-2 text-slate-600">
            Upload your LIM and record of title so buyers can see key documents are available. Buyers must pass
            identity checks before they can make an offer.
          </p>
          <ReadyVisual />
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

/** Small label so nobody mistakes a mock-up for real results. */
function ExampleTag({ onDark = false }: { onDark?: boolean }) {
  return (
    <span
      className={
        "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold " +
        (onDark ? "bg-white/20 text-white" : "bg-slate-200/70 text-slate-600")
      }
    >
      Example preview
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
      <ExampleTag />
      <div className="mt-3 flex items-start justify-between">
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
    <div aria-hidden="true" className="mt-6">
      <ExampleTag onDark />
      <ul className="mt-3 space-y-2">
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
    </div>
  );
}

function AutomationVisual() {
  return (
    <div aria-hidden="true" className="mt-6 space-y-2.5 rounded-2xl bg-slate-50 p-4 lg:mt-0">
      <ExampleTag />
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

function ListingVisual() {
  const steps = ["Details", "Photos", "Documents", "Publish"];
  return (
    <div aria-hidden="true" className="mt-6 rounded-2xl bg-slate-50 p-4 lg:mt-0">
      <ExampleTag />
      <div className="mt-3 flex gap-1.5">
        {steps.map((s, i) => (
          <span
            key={s}
            className={
              "flex-1 rounded-full py-1 text-center text-[11px] font-bold " +
              (i < 3 ? "bg-sunday-purple text-white" : "bg-white text-slate-500")
            }
          >
            {s}
          </span>
        ))}
      </div>
      <div className="mt-3 overflow-hidden rounded-2xl bg-white shadow-sm">
        <div className="h-20 bg-gradient-to-br from-sunday-peach-soft via-sunday-butter to-sunday-mint" />
        <div className="p-3">
          <p className="text-sm font-extrabold text-slate-900">12 Kauri Road, Grey Lynn</p>
          <p className="text-xs text-slate-500">4 bed {"\u00B7"} 2 bath {"\u00B7"} 2 parking</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold">
        {["Facebook", "WhatsApp", "Email", "Copy link"].map((s) => (
          <span key={s} className="rounded-full bg-white px-2.5 py-1 text-slate-600">
            {s}
          </span>
        ))}
      </div>
    </div>
  );
}

function ReadyVisual() {
  const docs = ["LIM report", "Record of title", "Builder's report (optional)"];
  return (
    <div aria-hidden="true" className="mt-6 rounded-2xl bg-slate-50 p-4">
      <ExampleTag />
      <div className="mt-3">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-sunday-mint px-3 py-1 text-xs font-bold text-emerald-800">
          {"\u2713"} Key documents available
        </span>
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {docs.map((d, i) => (
          <li key={d} className="flex items-center justify-between rounded-xl bg-white px-3 py-2">
            <span className="text-slate-700">{d}</span>
            <span className={"text-xs font-bold " + (i < 2 ? "text-emerald-700" : "text-slate-400")}>
              {i < 2 ? "Uploaded" : "\u2014"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
