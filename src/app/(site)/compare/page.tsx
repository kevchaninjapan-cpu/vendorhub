// src/app/(site)/compare/page.tsx
import Link from "next/link";
import { CompareTable } from "@/components/home/CompareSection";
import SavingsCalculator from "@/components/pricing/SavingsCalculator";

export const metadata = {
  title: "Agent vs VendorHub | VendorHub",
  description: "Compare selling with a real estate agent and selling privately with VendorHub.",
};

export default function ComparePage() {
  return (
    <main className="mx-auto max-w-7xl px-6 py-12 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">AGENT VS VENDORHUB</p>
        <h1 className="mt-3 text-4xl sm:text-5xl">Compare your selling options</h1>
        <p className="mt-4 text-lg text-slate-600">
          See how costs, responsibilities and support differ when you sell privately or through an agent.
        </p>
      </div>

      <div className="mx-auto mt-12 max-w-5xl">
        <CompareTable />
        <p className="mt-4 text-xs text-slate-500">
          Agent commission figures are examples from published New Zealand structures, before GST. With 15% GST added they are
          higher. Actual fees vary and can be negotiated, and some agencies charge less.
        </p>
      </div>

      <SavingsCalculator />

      <div className="mt-12 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Link
          href="/pricing#packs"
          className="inline-flex h-12 items-center justify-center rounded-full bg-sunday-purple px-7 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700"
        >
          Start my sale
        </Link>
        <Link
          href="/valuation"
          className="inline-flex h-12 items-center justify-center rounded-full border border-slate-200 bg-white px-7 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
        >
          Get my free valuation
        </Link>
      </div>
    </main>
  );
}
