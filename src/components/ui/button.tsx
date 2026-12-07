"use client";

import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "ghost" | "destructive" | "success";
type Size = "sm" | "md" | "lg";

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  fullWidth?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    leftIcon,
    rightIcon,
    fullWidth = false,
    className,
    children,
    disabled,
    type = "button",
    ...rest
  },
  ref
) {
  // Sunday: pill shape, bold text, soft lift on hover
  const base =
    "inline-flex items-center justify-center gap-2 rounded-full font-bold transition-all " +
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-background " +
    "disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]";

  const sizes: Record<Size, string> = {
    sm: "h-8 px-4 text-xs",
    md: "h-10 px-5 text-sm",
    lg: "h-12 px-7 text-base",
  };

  const variants: Record<Variant, string> = {
    // Main action: Sunday purple
    primary:
      "bg-sunday-purple text-white shadow-md hover:bg-blue-700 hover:shadow-xl " +
      "focus-visible:ring-sunday-purple",
    // Second action: white pill with lavender outline
    secondary:
      "border border-slate-200 bg-white text-slate-900 shadow-sm " +
      "hover:border-sunday-purple hover:text-sunday-purple focus-visible:ring-sunday-purple",
    ghost:
      "text-slate-700 hover:bg-slate-100 hover:text-sunday-purple focus-visible:ring-sunday-purple",
    // Status colours stay as they are, so warnings and success still read clearly
    destructive:
      "bg-red-600 text-white shadow-sm hover:bg-red-700 " +
      "focus-visible:ring-red-600",
    success:
      "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 " +
      "focus-visible:ring-emerald-600",
  };

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      className={cn(
        base,
        sizes[size],
        variants[variant],
        fullWidth && "w-full",
        className
      )}
      {...rest}
    >
      {loading ? <Spinner size="sm" /> : leftIcon}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
});
