// components/ui/textarea.tsx
"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

export const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, rows = 5, ...props }, ref) => {
    return (
      <textarea
        ref={ref}
        rows={rows}
        className={cn(
          // Base: matches Input
          "w-full rounded-xl border border-slate-200 bg-surface px-4 py-3 text-sm text-foreground shadow-sm transition",
          "placeholder:text-slate-400",
          // Resize + spacing
          "min-h-[120px] resize-y leading-relaxed",
          // Hover + focus
          "hover:border-slate-300",
          "focus:outline-none focus:border-sunday-purple focus:ring-4 focus:ring-sunday-purple/15",
          // Disabled
          "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:opacity-60",
          className
        )}
        {...props}
      />
    );
  }
);

Textarea.displayName = "Textarea";
