import { levelLabel, type Level } from "@/lib/crm/interest";

const STYLE: Record<Level, string> = {
  hot: "bg-red-50 text-red-700 ring-red-200/70",
  warm: "bg-amber-50 text-amber-800 ring-amber-200/70",
  cold: "bg-sky-50 text-sky-800 ring-sky-200/70",
  none: "bg-slate-100 text-slate-700 ring-slate-200",
};

// A small label beside a buyer's stage. Interest is how engaged they have been, which is separate from
// where they are in the sale. Shown only when it says something.
export default function InterestPill({ lead }: { lead: { interest_level?: Level | null; interest_source?: string | null } }) {
  const level = lead.interest_level;
  if (!level) return null;
  const source = lead.interest_source === "override" ? "override" : "automatic";
  if (level === "none" && source !== "override") return null;
  return (
    <span
      title={source === "override" ? "Set by you" : "Worked out from what they have done on this property"}
      className={"rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ring-inset " + STYLE[level]}
    >
      Interest: {levelLabel(level, source)}
    </span>
  );
}
