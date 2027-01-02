// src/components/home/SequenceVisual.tsx
// Small "product peek" visuals for the four steps in "How it works".
// Each one is a mini version of a real VendorHub screen, built from plain markup,
// so there are no extra image files to load and it stays sharp on every screen.
// All of them show made-up numbers and names, so each carries an "Example preview" label.
import Image from "next/image";
import { nzd } from "@/components/pricing/packs";
import { DEFAULT_MONTHS, DEFAULT_PRICE, estimateSavings, featuredPack } from "@/components/pricing/savings";

type Props = {
  /** 0 = estimate savings, 1 = set up listing, 2 = manage enquiries, 3 = convert and close */
  step: number;
  className?: string;
};

// Soft background colour behind each visual
const TINTS = ["bg-blue-50", "bg-sunday-peach-soft", "bg-sunday-mint", "bg-sunday-butter"];

const panel = "w-full max-w-sm rounded-2xl bg-white p-5 shadow-xl";
const tiny = "text-xs font-bold tracking-widest text-slate-500";

export default function SequenceVisual({ step, className = "" }: Props) {
  const tint = TINTS[step % TINTS.length];
  return (
    <div
      // Decorative. The text beside it already explains the step.
      aria-hidden="true"
      className={
        "relative flex min-h-[17rem] items-center justify-center overflow-hidden rounded-[28px] p-6 pt-12 sm:p-8 sm:pt-12 " +
        tint +
        " " +
        className
      }
    >
      <span className="absolute left-4 top-4 rounded-full bg-white/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
        Example preview
      </span>
      {step === 0 && <Savings />}
      {step === 1 && <Listing />}
      {step === 2 && <Inbox />}
      {step === 3 && <Offer />}
    </div>
  );
}

/* ---------- 01 Estimate savings: the calculator ---------- */
// Figures come from the shared savings maths (agentFees.ts and packs.ts), the same as the
// calculator, so nothing here is typed in by hand.
function Savings() {
  const pack = featuredPack();
  const est = estimateSavings(DEFAULT_PRICE, DEFAULT_MONTHS);
  const row = est.packs.find((r) => r.pack.id === pack.id) ?? est.packs[0];
  const share = Math.min(100, Math.max(0, Math.round((row.saving / Math.max(est.agentFee, 1)) * 100)));
  return (
    <div className={panel}>
      <p className={tiny}>EXAMPLE SALE PRICE</p>
      <p className="mt-1 text-2xl font-extrabold text-slate-900">{nzd(DEFAULT_PRICE)}</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">Example commission, before GST</p>
          <p className="mt-0.5 font-bold text-slate-900">{nzd(est.agentFee)}</p>
        </div>
        <div className="rounded-xl bg-slate-50 p-3">
          <p className="text-xs text-slate-500">
            VendorHub {pack.name} ({DEFAULT_MONTHS} months)
          </p>
          <p className="mt-0.5 font-bold text-slate-900">{nzd(row.total)}</p>
        </div>
      </div>
      <div className="mt-3 rounded-xl bg-sunday-purple p-4 text-white">
        <p className="text-xs font-bold tracking-widest text-white/75">ESTIMATED FEE SAVINGS</p>
        <p className="mt-0.5 text-3xl font-extrabold">{nzd(row.saving)}</p>
        <div className="mt-3 h-2 rounded-full bg-white/20">
          <div className="h-2 rounded-full bg-sunday-peach" style={{ width: share + "%" }} />
        </div>
      </div>
    </div>
  );
}

/* ---------- 02 Set up your listing once: a listing ready to share ---------- */
function Listing() {
  const channels = ["Facebook", "WhatsApp", "Email", "Copy link"];
  return (
    <div className={panel + " p-3"}>
      <div className="relative h-32 overflow-hidden rounded-xl bg-slate-100">
        <Image
          src="/images/hero-home.jpg"
          alt=""
          fill
          sizes="(min-width: 1024px) 24rem, 90vw"
          className="object-cover"
        />
        <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold text-sunday-purple shadow-sm">
          Ready to publish
        </span>
      </div>
      <div className="px-2 pb-2 pt-3">
        <p className="text-xl font-extrabold text-slate-900">$1,895,000</p>
        <p className="text-sm font-semibold text-slate-700">22 Kauri Street, Grey Lynn</p>
        <p className="text-xs text-slate-500">3 bed {"\u00B7"} 2 bath {"\u00B7"} 1 car</p>
        <p className={tiny + " mt-4"}>SHARE YOUR LISTING</p>
        <ul className="mt-2 flex flex-wrap gap-1.5">
          {channels.map((c) => (
            <li
              key={c}
              className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-sunday-purple ring-1 ring-inset ring-blue-200/70"
            >
              {c}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ---------- 03 Manage enquiries: the inbox ---------- */
function Inbox() {
  const rows = [
    { initials: "AT", tone: "bg-blue-50 text-sunday-purple", name: "Aroha T.", text: "Saturday at 11am?", chip: "Viewing booked", chipTone: "bg-emerald-50 text-emerald-700", unread: false },
    { initials: "DM", tone: "bg-sunday-peach-soft text-slate-800", name: "Daniel & Mei", text: "Is the LIM available?", chip: "Replied", chipTone: "bg-blue-50 text-sunday-purple", unread: false },
    { initials: "SP", tone: "bg-sunday-butter text-slate-800", name: "Sam P.", text: "Thanks, we're keen!", chip: "", chipTone: "", unread: true },
  ];
  return (
    <div className={panel + " p-4"}>
      <div className="flex items-center justify-between px-1 pb-3">
        <p className="font-bold text-slate-900">Messages</p>
        <span className="rounded-full bg-sunday-peach px-2.5 py-0.5 text-xs font-bold text-sunday-ink">
          3 new
        </span>
      </div>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li
            key={r.name}
            className={
              "flex items-center gap-3 rounded-xl px-3 py-2.5 " +
              (r.unread ? "bg-white ring-2 ring-inset ring-sunday-purple/30" : "bg-slate-50")
            }
          >
            <span
              className={
                "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold " + r.tone
              }
            >
              {r.initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900">{r.name}</p>
              <p className="truncate text-xs text-slate-500">{r.text}</p>
            </div>
            {r.chip ? (
              <span className={"hidden shrink-0 rounded-full px-2 py-0.5 text-xs font-bold sm:inline-block " + r.chipTone}>{r.chip}</span>
            ) : (
              <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-sunday-purple motion-safe:animate-pulse" />
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- 04 Convert and close: an offer arriving ---------- */
function Offer() {
  return (
    <div className={panel}>
      <div className="flex items-center justify-between">
        <p className={tiny}>OFFER RECEIVED</p>
        <span className="rounded-full bg-sunday-peach px-2.5 py-0.5 text-xs font-bold text-sunday-ink">New</span>
      </div>
      <p className="mt-1 text-3xl font-extrabold text-slate-900">$1,820,000</p>
      <p className="mt-1 text-xs text-slate-500">Subject to finance {"\u00B7"} Settlement 12 Feb</p>
      <div className="mt-4 flex gap-2">
        <span className="flex h-10 flex-1 items-center justify-center rounded-full bg-sunday-purple text-sm font-bold text-white shadow-md">
          Accept
        </span>
        <span className="flex h-10 flex-1 items-center justify-center rounded-full border border-slate-200 bg-white text-sm font-bold text-slate-900">
          Counter
        </span>
      </div>
      <div className="mt-4 flex items-center gap-3 rounded-xl bg-emerald-50 px-3 py-2.5">
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-bold text-emerald-700">
          {"\u2713"}
        </span>
        <p className="text-xs font-semibold text-emerald-900">Your lawyer reviews the agreement</p>
      </div>
    </div>
  );
}
