// components/ui/badge.tsx
import * as React from "react";
import { cn } from "@/lib/cn";

export type BadgeVariant =
  | "default"
  | "subtle"
  | "success"
  | "warning"
  | "purple"
  | "neutral";

// Sunday: soft pastel pills. Status colours (success, warning) stay as they are.
export function Badge({
  variant = "subtle",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { variant?: BadgeVariant }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset",
        variant === "default" && "bg-blue-50 text-sunday-purple ring-blue-200/70",
        variant === "subtle" && "bg-surface-2 text-slate-700 ring-slate-200/70",
        variant === "success" && "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
        variant === "warning" && "bg-amber-50 text-amber-700 ring-amber-200/70",
        variant === "purple" && "bg-blue-50 text-blue-700 ring-blue-200/70",
        variant === "neutral" && "bg-slate-50 text-slate-700 ring-slate-200/70",
        className
      )}
      {...props}
    />
  );
}
