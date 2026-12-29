// src/app/(site)/safety/page.tsx
import Link from "next/link";
import { SAFETY_POINTS, SafetyIcon } from "@/components/home/SafetySection";

export const metadata = {
  title: "Safety | VendorHub",
  description: "How VendorHub helps you sell your home privately and safely.",
};

const TIPS = [
  "Have a friend or family member with you at open homes and viewings.",
  "Put away valuables, keys, mail, prescription medicines and personal documents before buyers visit.",
  "Keep conversations in your VendorHub messages until you're comfortable sharing your details.",
  "Never share bank details or pay a fee because a buyer asks you to. Deposits go through a lawyer's trust account.",
  "Talk to your lawyer or conveyancer before you sign any agreement.",
];

export default function SafetyPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12 sm:py-20">
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">SAFETY</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">Selling privately, safely</h1>
        <p className="mt-4 text-lg text-slate-600">
          Selling without an agent means you&apos;re in charge. Here&apos;s how VendorHub helps you stay in control.
        </p>
      </div>

      <ul className="mt-12 grid gap-4 sm:grid-cols-2">
        {SAFETY_POINTS.map((p) => (
          <li key={p.title} className="rounded-[28px] bg-white p-6 shadow-md sm:p-7">
            <SafetyIcon>{p.icon}</SafetyIcon>
            <h2 className="mt-4 text-xl font-bold">{p.title}</h2>
            <p className="mt-2 text-slate-600">{p.desc}</p>
          </li>
        ))}
      </ul>

      <section className="mt-12 rounded-[28px] bg-sunday-mint p-6 sm:p-8">
        <h2 className="text-2xl">Safety tips for private sellers</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-slate-700">
          {TIPS.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <div className="mt-12 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/pricing#packs"
          className="inline-flex h-12 items-center justify-center rounded-full bg-sunday-purple px-7 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700"
        >
          Start my sale
        </Link>
        <Link
          href="/help"
          className="inline-flex h-12 items-center justify-center rounded-full border border-slate-200 bg-white px-7 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
        >
          Read common questions
        </Link>
      </div>
    </main>
  );
}
