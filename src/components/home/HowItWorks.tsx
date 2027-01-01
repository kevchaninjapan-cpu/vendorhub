// src/components/home/HowItWorks.tsx
// Compact four-step overview. Plain cards, no mock-ups, so it stays short on every screen.
import Band, { type BandTone } from "./Band";

export const HOW_STEPS = [
  {
    n: "01",
    title: "Know your numbers",
    desc: "Get a free valuation estimate, then see how much you could keep compared with paying an agent's commission.",
  },
  {
    n: "02",
    title: "Create your listing",
    desc: "Our guided wizard helps you write your listing and add photos. Upload your LIM and record of title so buyers can see key documents are available.",
  },
  {
    n: "03",
    title: "Meet serious buyers",
    desc: "Buyers book viewings online and message you in one inbox. They must pass identity checks before they can make an offer.",
  },
  {
    n: "04",
    title: "Negotiate and sell",
    desc: "Accept, counter or decline offers on one clear timeline, then hand over to your lawyer or conveyancer to finalise the sale.",
  },
];

export default function HowItWorks({ tone = "plain" }: { tone?: BandTone }) {
  return (
    <Band id="how-it-works" tone={tone}>
      <p className="text-center text-xs font-bold tracking-widest text-sunday-purple">HOW IT WORKS</p>
      <h2 className="mt-2 text-center text-3xl sm:text-4xl">From valuation to sold, in four steps</h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
        A guided path built for private sellers, with help at every step if you want it.
      </p>
      <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {HOW_STEPS.map(({ n, title, desc }) => (
          <li key={n} className="rounded-[28px] bg-white p-6 shadow-md">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sunday-purple text-base font-extrabold text-white">
              {n}
            </span>
            <h3 className="mt-4 text-lg font-bold">{title}</h3>
            <p className="mt-2 text-sm text-slate-600">{desc}</p>
          </li>
        ))}
      </ol>
    </Band>
  );
}
