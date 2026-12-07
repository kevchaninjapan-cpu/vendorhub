// src/components/ui/index.tsx
import * as React from "react";
import { cn } from "@/lib/cn";

/**
 * Minimal, dependency-light UI primitives.
 * Safe "barrel" to satisfy imports like: import { Card, Button } from "@/components/ui".
 * Styled to match the Sunday theme and the components in button.tsx, card.tsx and badge.tsx.
 */

export function Button(
  props: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "outline" | "ghost" }
) {
  const { className, variant = "default", ...rest } = props;

  const variantClass =
    variant === "outline"
      ? "border border-slate-200 bg-white text-slate-900 shadow-sm hover:border-sunday-purple hover:text-sunday-purple"
      : variant === "ghost"
        ? "bg-transparent text-slate-700 hover:bg-slate-100 hover:text-sunday-purple"
        : "bg-sunday-purple text-white shadow-md hover:bg-blue-700 hover:shadow-xl";

  return (
    <button
      {...rest}
      className={cn(
        "inline-flex items-center justify-center rounded-full px-5 py-2.5 text-sm font-bold transition-all",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sunday-purple focus-visible:ring-offset-2",
        "disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98]",
        variantClass,
        className
      )}
    />
  );
}

export function Badge(props: React.HTMLAttributes<HTMLSpanElement>) {
  const { className, ...rest } = props;
  return (
    <span
      {...rest}
      className={cn(
        "inline-flex items-center rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-sunday-purple ring-1 ring-inset ring-blue-200/70",
        className
      )}
    />
  );
}

export function Card(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...rest } = props;
  return <div {...rest} className={cn("rounded-2xl bg-surface shadow-md", className)} />;
}

export function CardHeader(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...rest } = props;
  return <div {...rest} className={cn("p-6 pb-3", className)} />;
}

export function CardTitle(props: React.HTMLAttributes<HTMLHeadingElement>) {
  const { className, ...rest } = props;
  return <h3 {...rest} className={cn("text-lg font-bold", className)} />;
}

export function CardDescription(props: React.HTMLAttributes<HTMLParagraphElement>) {
  const { className, ...rest } = props;
  return <p {...rest} className={cn("text-sm text-slate-600", className)} />;
}

export function CardContent(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...rest } = props;
  return <div {...rest} className={cn("px-6 pb-6", className)} />;
}

export function CardFooter(props: React.HTMLAttributes<HTMLDivElement>) {
  const { className, ...rest } = props;
  return <div {...rest} className={cn("px-6 pb-6 pt-0", className)} />;
}
