// components/ui/input.tsx
"use client";

import * as React from "react";
import { cn } from "@/lib/cn";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", ...props }, ref) => {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(
          // Base: white field on the lavender page
          "w-full rounded-xl border border-slate-200 bg-surface px-4 py-2.5 text-sm text-foreground shadow-sm transition",
          "placeholder:text-slate-400",
          // Hover + focus: purple outline and soft purple glow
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

Input.displayName = "Input";
