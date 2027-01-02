// src/components/home/CompareSection.tsx
// Short "Agent vs VendorHub" comparison. Fee figures come from the shared
// agentFees and packs files, so they always match the savings calculator.
// The home page shows the four rows that matter most; the full list is exported
// for the /compare page. Stacks into cards on phones (no sideways scrolling).
import Link from "next/link";
import { agentFeeExampleRange } from "@/lib/valuation/agentFees";
import { nzd } from "@/components/pricing/packs";
import { startingPriceText } from "@/components/pricing/startingPrice";
import Band, { type BandTone } from "./Band";

const EXAMPLE_PRICE = 1_200_000;

export const COMPARE_ROWS: { label: string; agent: string; us: string }[] = [
  {
    label: "What you pay",
    agent: `Commission. On a $1.2m sale, examples run from ${nzd(agentFeeExampleRange(EXAMPLE_PRICE).low)} to ${nzd(agentFeeExampleRange(EXAMPLE_PRICE).high)} before GST.`,
    us: `${startingPriceText()} incl. GST. No sales commission.`,
  },
  {
    label: "Who sets the price",
    agent: "You, guided by the agent's appraisal.",
    us: "You, with a free valuation estimate to start from.",
  },
  {
    label: "Who talks to buyers",
    agent: "The agent, on your behalf.",
    us: "You, directly, in one inbox.",
  },
  {
    label: "Viewings",
    agent: "Run by the agent.",
    us: "You set the times and buyers book online.",
  },
  {
    label: "Offers",
    agent: "Presented to you by the agent.",
    us: "You see every offer in writing and reply yourself.",
  },
  {
    label: "Legal side",
    agent: "Your lawyer or conveyancer.",
    us: "Your lawyer or conveyancer, the same as any sale.",
  },
];

/** The shorter list shown on the home page. */
const HOME_LABELS = ["What you pay", "Who talks to buyers", "Offers", "Legal side"];
export const HOME_COMPARE_ROWS = COMPARE_ROWS.filter((r) => HOME_LABELS.includes(r.label));

export function CompareTable({ rows = COMPARE_ROWS }: { rows?: typeof COMPARE_ROWS }) {
  return (
    <div className="rounded-[28px] bg-white p-4 shadow-md sm:p-6">
      <div className="hidden grid-cols-[1fr_1.3fr_1.3fr] gap-4 px-3 pb-3 text-xs font-bold tracking-widest sm:grid">
        <span className="text-slate-500">&nbsp;</span>
        <span className="text-slate-500">WITH AN AGENT</span>
        <span className="text-sunday-purple">WITH VENDORHUB</span>
      </div>
      <ul className="space-y-2">
        {rows.map((r) => (
          <li key={r.label} className="grid gap-2 rounded-2xl bg-slate-50 p-4 sm:grid-cols-[1fr_1.3fr_1.3fr] sm:gap-4">
            <p className="font-bold text-slate-900">{r.label}</p>
            <div>
              <p className="text-xs font-bold tracking-widest text-slate-500 sm:hidden">WITH AN AGENT</p>
              <p className="text-sm text-slate-600">{r.agent}</p>
            </div>
            <div className="rounded-xl bg-blue-50 px-3 py-2 sm:-my-1">
              <p className="text-xs font-bold tracking-widest text-sunday-purple sm:hidden">WITH VENDORHUB</p>
              <p className="text-sm font-semibold text-slate-900">{r.us}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function CompareSection({ tone = "plain" }: { tone?: BandTone }) {
  return (
    <Band id="compare" tone={tone} width="max-w-5xl">
      <p className="text-center text-xs font-bold tracking-widest text-sunday-purple">AGENT VS VENDORHUB</p>
      <h2 className="mt-2 text-center text-3xl sm:text-4xl">Compare your selling options</h2>
      <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600">
        Compare costs, responsibilities and support. Sale outcomes can differ.
      </p>
      <div className="mt-8">
        <CompareTable rows={HOME_COMPARE_ROWS} />
      </div>
      <p className="mt-6 text-center">
        <Link href="/compare" className="text-sm font-bold text-sunday-purple hover:underline">
          See the full comparison {"\u2192"}
        </Link>
      </p>
    </Band>
  );
}
