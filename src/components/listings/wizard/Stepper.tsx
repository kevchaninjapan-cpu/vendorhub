"use client";

const STEPS = ["Address", "Details", "Media", "Disclosures", "Review"] as const;

type Props = { current: number; onJump?: (i: number) => void };

export function Stepper({ current, onJump }: Props) {
  return (
    <ol
      aria-label="Listing steps"
      className="flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-surface p-1.5 shadow-sm ring-1 ring-inset ring-slate-200"
    >
      {STEPS.map((label, i) => {
        const active = i === current;
        const done = i < current;
        return (
          <li key={label}>
            <button
              type="button"
              onClick={() => onJump?.(i)}
              disabled={i > current}
              aria-current={active ? "step" : undefined}
              className={
                "flex items-center gap-2 whitespace-nowrap rounded-full py-1.5 pl-1.5 pr-4 text-sm font-bold transition disabled:cursor-default " +
                (active
                  ? "bg-sunday-purple text-white shadow-sm"
                  : done
                    ? "text-slate-700 hover:bg-slate-50 hover:text-sunday-purple"
                    : "text-slate-400")
              }
            >
              <span
                className={
                  "flex h-7 w-7 items-center justify-center rounded-full text-xs " +
                  (active
                    ? "bg-white/20 text-white"
                    : done
                      ? "bg-sunday-mint text-emerald-700"
                      : "bg-slate-100 text-slate-400")
                }
              >
                {done ? "✓" : i + 1}
              </span>
              {label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}
