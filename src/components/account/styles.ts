// Shared Sunday class names for the account area, so every page matches.
export const card = "rounded-2xl bg-surface p-6 shadow-md";

export const pillPrimary =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-sunday-purple px-5 text-sm font-bold text-white shadow-md transition hover:bg-blue-700 hover:shadow-xl disabled:cursor-not-allowed disabled:opacity-60";

export const pillOutline =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-5 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple disabled:cursor-not-allowed disabled:opacity-60";

export const pillDanger =
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-red-200 bg-white px-5 text-sm font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60";

// Smaller pills for buttons inside lists and cards
export const pillSm = {
  primary:
    "inline-flex h-8 items-center justify-center rounded-full bg-sunday-purple px-3.5 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60",
  outline:
    "inline-flex h-8 items-center justify-center rounded-full border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 transition hover:border-sunday-purple hover:text-sunday-purple disabled:cursor-not-allowed disabled:opacity-60",
  danger:
    "inline-flex h-8 items-center justify-center rounded-full border border-red-200 bg-white px-3.5 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60",
};

export const textLink =
  "font-bold text-sunday-purple underline underline-offset-2 transition-colors hover:text-blue-700";

export const field =
  "w-full rounded-xl border border-slate-200 bg-surface px-4 py-2.5 text-sm text-foreground shadow-sm transition placeholder:text-slate-400 hover:border-slate-300 focus:border-sunday-purple focus:outline-none focus:ring-4 focus:ring-sunday-purple/15 disabled:cursor-not-allowed disabled:opacity-60";

export const label = "mb-1.5 block text-sm font-bold text-slate-900";

// File picker: the "Choose file" part becomes a soft purple pill
export const fileInput =
  "block w-full cursor-pointer rounded-xl border border-dashed border-slate-300 bg-slate-50 p-2 text-sm text-slate-600 transition hover:border-sunday-purple " +
  "file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-bold file:text-sunday-purple hover:file:bg-blue-100";

// Selectable pill (days, slots, filters). Pass whether it's selected.
export const choice = (on: boolean) =>
  "rounded-full border px-4 py-2 text-xs font-bold transition " +
  (on
    ? "border-sunday-purple bg-sunday-purple text-white shadow-sm"
    : "border-slate-200 bg-white text-slate-700 hover:border-sunday-purple hover:text-sunday-purple");

// Tick box or radio card that highlights itself when ticked (no extra code needed)
export const checkCard =
  "flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-surface px-4 py-3 text-sm transition hover:border-slate-300 " +
  "has-[:checked]:border-sunday-purple has-[:checked]:bg-blue-50";

// Message boxes. Status colours stay standard so they read clearly.
export const notice = {
  info: "rounded-2xl bg-blue-50 p-5 text-sm text-slate-800 ring-1 ring-inset ring-blue-200/70",
  success: "rounded-2xl bg-emerald-50 p-5 text-sm text-emerald-900 ring-1 ring-inset ring-emerald-200/70",
  warning: "rounded-2xl bg-sunday-butter p-5 text-sm text-slate-800 ring-1 ring-inset ring-amber-200/70",
  error: "rounded-2xl bg-red-50 p-5 text-sm text-red-800 ring-1 ring-inset ring-red-200/70",
};

// Smaller one-line message (inside forms)
export const inlineNotice = (kind: "ok" | "error") =>
  "rounded-xl px-4 py-3 text-sm font-semibold ring-1 ring-inset " +
  (kind === "ok" ? "bg-emerald-50 text-emerald-800 ring-emerald-200/70" : "bg-red-50 text-red-700 ring-red-200/70");
