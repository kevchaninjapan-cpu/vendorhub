// src/app/(site)/pricing/page.tsx
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Pricing | VendorHub",
  description:
    "Sell your home privately with VendorHub. One upfront fee, a small monthly fee while you're listed, and no commission.",
};

type Pack = {
  id: "starter" | "pro" | "elite";
  name: string;
  tag: string;
  price: string;
  monthly: string;
  summary: string;
  includesFrom?: string;
  features: string[];
  featured?: boolean;
};

const PACKS: Pack[] = [
  {
    id: "starter",
    name: "Starter",
    tag: "Do it yourself",
    price: "$649",
    monthly: "+ $49/mo while listed",
    summary: "For confident sellers who want the tools and will run the sale themselves.",
    features: [
      "Listing toolkit",
      "A–Z private sale checklist",
      "Shared inbox for every enquiry",
      "Buyer tracking and automated follow-ups",
      "Your own property website",
      "Open home scheduler",
      "Marketing essentials",
      "Self-serve help centre",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tag: "Do it with you",
    price: "$1,990",
    monthly: "+ $99/mo while listed",
    summary: "For sellers who want more reach and a hand with the heavy lifting.",
    includesFrom: "Everything in Starter, plus:",
    features: [
      "Full automation",
      "Buyer lead pipeline",
      "Professionally designed marketing material",
      "Floor plan import",
      "Paid social media advertising",
      "Wider listing distribution",
      "Open home integration",
    ],
    featured: true,
  },
  {
    id: "elite",
    name: "Elite",
    tag: "Done for you",
    price: "$3,990",
    monthly: "+ $149/mo while listed",
    summary: "For sellers who want it handled end to end, with priority help.",
    includesFrom: "Everything in Pro, plus:",
    features: [
      "Advanced listing distribution",
      "Offer management",
      "Handover to your lawyer",
      "Contract-ready document bundle",
      "Priority support",
    ],
  },
];

const ADD_ONS = [
  {
    icon: "🗂️",
    name: "Listing concierge",
    desc: "We set up and polish your listing for you.",
  },
  {
    icon: "📣",
    name: "Social media advertising concierge",
    desc: "We plan and run your social media ads.",
  },
  {
    icon: "📸",
    name: "Professional photo bundle",
    desc: "Professional photos to make your home stand out.",
  },
  {
    icon: "🏡",
    name: "Open home hosting",
    desc: "A VendorHub host runs your open homes.",
  },
];

function Check({ light = false }: { light?: boolean }) {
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

export default function PricingPage() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-20">
      {/* ================= INTRO ================= */}
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">PRICING</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">Choose how much help you want</h1>
        <p className="mt-4 text-lg text-slate-600">
          One upfront fee, a small monthly fee while you&apos;re listed, and no
          commission.
        </p>
      </div>

      {/* ================= PACKS ================= */}
      <div className="mt-16 grid items-stretch gap-6 lg:grid-cols-3">
        {PACKS.map((pack) => {
          const f = !!pack.featured;
          return (
            <section
              key={pack.id}
              aria-labelledby={"pack-" + pack.id}
              className={
                "relative flex flex-col rounded-2xl p-8 transition " +
                (f
                  ? "bg-sunday-purple text-white shadow-xl lg:-my-4 lg:py-12"
                  : "bg-white shadow-md hover:-translate-y-1 hover:shadow-lg")
              }
            >
              {f && (
                <span className="absolute -top-3.5 left-8 rounded-full bg-sunday-peach px-3 py-1 text-xs font-bold text-sunday-ink">
                  Most popular
                </span>
              )}

              <p
                className={
                  "text-xs font-bold tracking-widest " +
                  (f ? "text-blue-100" : "text-sunday-purple")
                }
              >
                {pack.tag.toUpperCase()}
              </p>
              <h2 id={"pack-" + pack.id} className="mt-2 text-2xl">
                {pack.name} Pack
              </h2>

              <div className="mt-5">
                <span className="text-5xl font-extrabold tracking-tight">{pack.price}</span>
                <p className={"mt-1 text-sm " + (f ? "text-blue-100" : "text-slate-600")}>
                  {pack.monthly}
                </p>
              </div>

              <p className={"mt-5 text-sm " + (f ? "text-white/85" : "text-slate-600")}>
                {pack.summary}
              </p>

              <div
                className={
                  "mt-6 flex-1 border-t pt-6 " + (f ? "border-white/20" : "border-slate-200")
                }
              >
                {pack.includesFrom && (
                  <p className={"mb-3 text-sm font-bold " + (f ? "text-white" : "text-slate-900")}>
                    {pack.includesFrom}
                  </p>
                )}
                <ul className="space-y-3">
                  {pack.features.map((item) => (
                    <li key={item} className="flex gap-3 text-sm">
                      <Check light={f} />
                      <span className={f ? "text-white/90" : "text-slate-700"}>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={"/auth/sign-up?pack=" + pack.id}
                className={
                  "mt-8 block rounded-full px-6 py-3.5 text-center text-sm font-bold transition hover:-translate-y-0.5 " +
                  (f
                    ? "bg-white text-sunday-purple shadow-md"
                    : "border border-slate-200 bg-white text-slate-900 hover:border-sunday-purple hover:text-sunday-purple")
                }
              >
                Choose {pack.name}
              </Link>
            </section>
          );
        })}
      </div>

      {/* ================= ADD-ONS ================= */}
      <section className="mt-28">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-widest text-sunday-purple">ADD-ONS</p>
          <h2 className="mt-3 text-3xl">Extra help when you need it</h2>
          <p className="mt-3 text-slate-600">Add any of these to any pack.</p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {ADD_ONS.map((a) => (
            <div key={a.name} className="rounded-2xl bg-white p-6 shadow-md">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sunday-peach-soft text-xl">
                {a.icon}
              </div>
              <h3 className="mt-4 text-base font-bold">{a.name}</h3>
              <p className="mt-1 text-sm text-slate-600">{a.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= SAVINGS NOTE ================= */}
      <section className="mt-28 rounded-[32px] bg-sunday-mint px-8 py-14 text-center">
        <h2 className="text-3xl">Keep more of your sale price</h2>
        <p className="mx-auto mt-3 max-w-xl text-slate-700">
          On a $1.2 million home, a 2.5% agent commission is $30,000. With the
          Pro Pack, your upfront fee is $1,990.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <Link
            href="/auth/sign-up?pack=pro"
            className="rounded-full bg-sunday-purple px-7 py-3.5 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700"
          >
            Start selling now
          </Link>
          <Link
            href="/"
            className="rounded-full border border-slate-200 bg-white px-7 py-3.5 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
          >
            Calculate your savings
          </Link>
        </div>
      </section>
    </main>
  );
}
