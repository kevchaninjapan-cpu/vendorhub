// src/app/(site)/help/page.tsx
import Link from "next/link";
import { FaqList } from "@/components/home/FaqSection";
import { ACCOUNT_FAQS, BUYER_FAQS, SELLER_FAQS } from "@/components/help/faqs";

export const metadata = {
  title: "Help centre | VendorHub",
  description: "Answers to common questions about selling and buying privately with VendorHub.",
};

const GROUPS = [
  { id: "selling", title: "Selling", items: SELLER_FAQS },
  { id: "buying", title: "Buying", items: BUYER_FAQS },
  { id: "account", title: "Your account", items: ACCOUNT_FAQS },
];

export default function HelpPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 sm:py-20">
      <p className="text-xs font-bold tracking-widest text-sunday-purple">HELP CENTRE</p>
      <h1 className="mt-3 text-4xl sm:text-5xl">How can we help?</h1>
      <nav aria-label="Help topics" className="mt-6 flex flex-wrap gap-2">
        {GROUPS.map((g) => (
          <a
            key={g.id}
            href={`#${g.id}`}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-slate-700 transition hover:border-sunday-purple hover:text-sunday-purple"
          >
            {g.title}
          </a>
        ))}
      </nav>

      {GROUPS.map((g) => (
        <section key={g.id} id={g.id} className="mt-12 scroll-mt-24">
          <h2 className="mb-4 text-2xl">{g.title}</h2>
          <FaqList items={g.items} />
        </section>
      ))}

      <div className="mt-14 rounded-[28px] bg-sunday-mint p-6 text-center sm:p-8">
        <p className="font-bold text-slate-900">Can&apos;t find your answer?</p>
        <p className="mt-1 text-sm text-slate-700">Send us a message and we&apos;ll get back to you.</p>
        <Link
          href="/contact"
          className="mt-4 inline-flex h-11 items-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-blue-700"
        >
          Contact us
        </Link>
      </div>
    </main>
  );
}
