import { cn } from "@/lib/cn";

export function ProgressBar({
  value,
  className,
  label,
}: {
  value: number; // 0..100
  className?: string;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, value));

  return (
    <div className={cn("space-y-1.5", className)}>
      {label && (
        <div className="flex justify-between text-xs font-semibold text-slate-600">
          <span>{label}</span>
          <span>{Math.round(pct)}%</span>
        </div>
      )}
      <div
        className="h-2 w-full overflow-hidden rounded-full bg-slate-200"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct)}
        aria-label={label}
      >
        <div
          className="h-full rounded-full bg-sunday-purple transition-[width] duration-300 ease-out"
          style={{ width: pct + "%" }}
        />
      </div>
    </div>
  );
}
