// src/components/auth/authStyles.ts
// Shared Sunday-theme classes for the sign-in, sign-up and password pages.
// Inputs use text-base so phones don't zoom in when a field is tapped.

export const authStyles = {
  label: "grid gap-2 text-sm font-bold text-slate-900",
  input:
    "h-12 w-full rounded-full border border-slate-200 bg-white px-5 text-base font-normal text-slate-900 shadow-sm outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-sunday-purple focus:ring-4 focus:ring-sunday-purple/15",
  hint: "text-xs font-normal text-slate-600",
  button:
    "inline-flex h-12 w-full items-center justify-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-xl transition hover:-translate-y-0.5 hover:bg-blue-700 disabled:translate-y-0 disabled:cursor-not-allowed disabled:opacity-60",
  error: "rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-700",
  success: "rounded-2xl bg-sunday-mint px-5 py-4 text-sm text-emerald-900",
  waiting: "rounded-2xl bg-sunday-butter px-5 py-4 text-sm text-amber-900",
  link: "font-bold text-sunday-purple hover:underline",
  footer: "text-center text-sm text-slate-600",
} as const;
