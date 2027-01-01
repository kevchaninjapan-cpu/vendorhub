// src/components/home/BuyerSection.tsx
// Short "Buying a home?" section for the home page. Evergreen on purpose:
// no sample listings, prices or counts, so it is always true.
// Every point matches the buyer questions in help/faqs.ts.
import Link from "next/link";
import Band, { type BandTone } from "./Band";

const POINTS = [
  {
    title: "Free for buyers",
    desc: "Searching, saving homes, messaging owners, booking viewings and making offers cost you nothing.",
    icon: <path d="M12 3v18M16.5 7.5C16.5 6 14.5 5 12 5S7.5 6 7.5 8c0 4.5 9 2.5 9 7 0 2-2 3-4.5 3s-4.5-1-4.5-2.5" />,
  },
  {
    title: "Deal with the owner",
    desc: "Message the owner and book viewings directly, all in one place.",
    icon: <path d="M4 5h16v11H8l-4 4V5z" />,
  },
  {
    title: "Alerts for new homes",
    desc: "Save a search and we email you when a new home matches, at most once a day.",
    icon: <path d="M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 0 0 4 0" />,
  },
  {
    title: "Offers with identity checks",
    desc: "Verify your identity once so you can make offers. Your lawyer checks the formal agreement.",
    icon: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3zm-3 9 2 2 4-4" />,
  },
];

export default function BuyerSection({ tone = "plain" }: { tone?: BandTone }) {
  return (
    <Band id="buyers" tone={tone}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-center">
        <div>
          <p className="text-xs font-bold tracking-widest text-sunday-purple">FOR BUYERS</p>
          <h2 className="mt-2 text-3xl sm:text-4xl">Looking to buy? Deal directly with the owner.</h2>
          <p className="mt-3 text-slate-600">
            Browse homes from private owners, save the ones you like and get in touch when you are ready.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/buy"
              className="inline-flex h-12 items-center justify-center rounded-full bg-sunday-purple px-7 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700"
            >
              Browse homes
            </Link>
            <Link
              href="/buying"
              className="inline-flex h-12 items-center justify-center rounded-full border border-slate-200 bg-white px-7 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
            >
              How buying works
            </Link>
          </div>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2">
          {POINTS.map((p) => (
            <li key={p.title} className="rounded-[28px] bg-white p-6 shadow-md">
              <span
                aria-hidden="true"
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-blue-50 text-sunday-purple"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {p.icon}
                </svg>
              </span>
              <h3 className="mt-4 text-lg font-bold">{p.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{p.desc}</p>
            </li>
          ))}
        </ul>
      </div>
    </Band>
  );
}
