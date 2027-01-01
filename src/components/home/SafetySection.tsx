// src/components/home/SafetySection.tsx
// Five reassurance points. Each one describes something VendorHub already does.
import Link from "next/link";
import Band, { type BandTone } from "./Band";

export const SAFETY_POINTS = [
  {
    title: "Identity checks before offers",
    desc: "Buyers must pass an identity check before they can make an offer on your home.",
    icon: <path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3zm-3 9 2 2 4-4" />,
  },
  {
    title: "Talk in one inbox",
    desc: "Chat with buyers in your VendorHub messages. You decide when to share your phone number or email.",
    icon: <path d="M4 5h16v11H8l-4 4V5z" />,
  },
  {
    title: "Viewings on your terms",
    desc: "You set the open home times. Buyers book online, so you know who is coming.",
    icon: (
      <>
        <rect x="4" y="5" width="16" height="15" rx="2" />
        <path d="M8 3v4M16 3v4M4 10h16" />
      </>
    ),
  },
  {
    title: "Offers in writing",
    desc: "Every offer, counter and reply is kept on one clear timeline you can look back on.",
    icon: <path d="M7 3h7l5 5v13H7V3zm7 0v5h5M10 13h6M10 17h6" />,
  },
  {
    title: "Your lawyer finalises",
    desc: "Your lawyer or conveyancer prepares or checks the agreement and handles settlement. Talk to them before you sign anything.",
    icon: <path d="M12 3v18M5 7h14M5 7l-3 6a3 3 0 0 0 6 0L5 7zm14 0-3 6a3 3 0 0 0 6 0l-3-6zM8 21h8" />,
  },
];

export function SafetyIcon({ children }: { children: React.ReactNode }) {
  return (
    <span aria-hidden="true" className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-sunday-purple">
      <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </span>
  );
}

export default function SafetySection({ tone = "plain" }: { tone?: BandTone }) {
  return (
    <Band id="safety" tone={tone}>
      <div className="max-w-2xl">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">SAFETY</p>
        <h2 className="mt-2 text-3xl sm:text-4xl">Selling privately, safely</h2>
        <p className="mt-3 text-lg text-slate-600">
          You stay in control of who you talk to, who visits and what you agree to.
        </p>
      </div>

      <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {SAFETY_POINTS.map((p) => (
          <li key={p.title} className="rounded-[28px] bg-white p-6 shadow-md">
            <SafetyIcon>{p.icon}</SafetyIcon>
            <h3 className="mt-4 text-lg font-bold">{p.title}</h3>
            <p className="mt-2 text-sm text-slate-600">{p.desc}</p>
          </li>
        ))}
      </ul>

      <p className="mt-6">
        <Link href="/safety" className="text-sm font-bold text-sunday-purple hover:underline">
          How we keep private sales safe {"\u2192"}
        </Link>
      </p>
    </Band>
  );
}
