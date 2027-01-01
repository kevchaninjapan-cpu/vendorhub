// src/components/home/FaqSection.tsx
// Questions that open and close (native <details>, so no extra JavaScript and
// it works with a keyboard). Used on the home page and the /help page.

import Link from "next/link";
import type { Faq } from "@/components/help/faqs";

export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="space-y-3">
      {items.map((f) => (
        <details key={f.q} className="group rounded-[20px] bg-white px-5 py-4 shadow-sm sm:px-6">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-slate-900 [&::-webkit-details-marker]:hidden">
            {f.q}
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-lg text-sunday-purple transition-transform group-open:rotate-45"
            >
              +
            </span>
          </summary>
          <p className="mt-3 text-slate-600">{f.a}</p>
        </details>
      ))}
    </div>
  );
}

export default function FaqSection({ items }: { items: Faq[] }) {
  return (
    <section id="faq" className="mx-auto max-w-3xl scroll-mt-24 px-6 pt-28">
      <p className="text-center text-xs font-bold tracking-widest text-sunday-purple">QUESTIONS</p>
      <h2 className="mt-2 text-center text-3xl sm:text-4xl">Common questions</h2>
      <div className="mt-10">
        <FaqList items={items} />
      </div>
      <p className="mt-8 text-center text-sm text-slate-600">
        Still have a question?{" "}
        <Link href="/help" className="font-bold text-sunday-purple hover:underline">
          Visit the help centre
        </Link>
      </p>
    </section>
  );
}
