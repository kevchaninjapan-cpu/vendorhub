// src/components/home/FeatureBento.tsx
// "What's included" section of the landing page.
// Five cards of different widths (a "bento" layout), each with a small mock-up of the feature.
// Plain markup only, so there are no extra image files and it stays sharp on every screen.
//
// Savings and identity checks are not repeated here: the savings calculator and the
// safety section already cover them, so each idea appears once on the page.
// Mock-ups that show made-up numbers or names are labelled "Example preview".
import Band, { type BandTone } from "./Band";

const tiny = "text-xs font-bold tracking-widest text-slate-500";
const card =
  "rounded-[28px] bg-white p-7 shadow-md transition duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-8";
const wide = " lg:col-span-2 lg:grid lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-10";
const full = " lg:col-span-3 lg:grid lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-10";

export default function FeatureBento({ tone = "plain" }: { tone?: BandTone }) {
  return (
    <Band id="features" tone={tone}>
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">WHAT&apos;S INCLUDED</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">Everything you need to sell without an agent</h2>
        <p className="mt-3 text-lg text-slate-600">
          The tools, reach and structure an agent would give you, without the commission.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        {/* 1. Listing (wide) */}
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

        {/* 4. Next steps (wide) */}
        <article className={card + wide}>
          <div>
            <IconTile tone="bg-sunday-peach-soft text-orange-600">
              <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z" />
            </IconTile>
            <h3 className="mt-5 text-xl font-bold">Never miss a buyer</h3>
            <p className="mt-2 text-slate-600">
              One inbox, recommended next steps and reminders for your own follow-ups, so no buyer slips through. You send
              every reply yourself.
            </p>
          </div>
          <NextStepsVisual />
        </article>

        {/* 5. Documents (full width) */}
        <article className={card + full}>
          <div>
            <IconTile tone="bg-sunday-mint text-emerald-700">
              <path d="M7 3h7l5 5v13H7V3zm7 0v5h5M10 13h6M10 17h6" />
            </IconTile>
            <h3 className="mt-5 text-xl font-bold">Documents buyers can see</h3>
            <p className="mt-2 text-slate-600">
              Gather your LIM, title, building report and more in one information pack. Each document gets a privacy
              check before buyers see it, and you choose who can download it.
            </p>
          </div>
          <ReadyVisual />
        </article>
      </div>
    </Band>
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

function NextStepsVisual() {
  return (
    <div aria-hidden="true" className="mt-6 space-y-2.5 rounded-2xl bg-slate-50 p-4 lg:mt-0">
      <ExampleTag />
      <div className="max-w-[80%] rounded-2xl rounded-bl-md bg-white px-4 py-2.5 text-sm text-slate-800 shadow-sm">
        Is the LIM available?
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-sm">
        <span>Next step: reply to Daniel &amp; Mei</span>
        <span className="shrink-0 rounded-full bg-sunday-butter px-2 py-0.5 font-bold text-slate-700">Waiting 3 hours</span>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl bg-sunday-butter px-4 py-2.5 text-xs font-semibold text-slate-800">
        <span>Reminder for you: follow up after Saturday&apos;s open home</span>
        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 font-bold text-slate-600">Tomorrow</span>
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
    <div aria-hidden="true" className="mt-6 rounded-2xl bg-slate-50 p-4 lg:mt-0">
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
