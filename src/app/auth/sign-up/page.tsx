"use client";

// src/app/auth/sign-up/page.tsx
// Create an account. Keeps the pack chosen on the pricing page (?pack=starter|pro|elite),
// lets the seller change it here, and saves it to the new user's profile data as
// `selected_pack` so the payment step can pick it up later.
import Link from "next/link";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabaseBrowser";
import AuthShell from "@/components/auth/AuthShell";
import { authStyles as s } from "@/components/auth/authStyles";
import { PACKS, nzd, type PackId } from "@/components/pricing/packs";
import { onboardingDestination, initialIntent, signInHref } from "@/lib/auth/onboarding";
import { firstPayment } from "@/components/pricing/firstPayment";

// Only accept the three real pack names; anything else counts as "no pack chosen".
function toPackId(value: string | null): PackId | null {
  const id = (value ?? "").trim().toLowerCase();
  return PACKS.some((p) => p.id === id) ? (id as PackId) : null;
}

export default function SignUpPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-background" />}>
      <SignUpForm />
    </Suspense>
  );
}

type Done = { email: string; signedIn: boolean; pack: PackId | null; destination: string };

function SignUpForm() {
  const params = useSearchParams();

  const [pack, setPack] = useState<PackId | null>(() => toPackId(params.get("pack") ?? new URLSearchParams((params.get("next") ?? "").split("?")[1] ?? "").get("pack")));
  const [intent, setIntent] = useState(() => initialIntent(params.get("intent"), pack, params.get("next")));
  const [showPassword, setShowPassword] = useState(false);
  const destination = onboardingDestination(intent, intent === "sell" ? pack : null, params.get("next"));
  const loginHref = signInHref(destination);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const chosen = intent === "sell" ? PACKS.find((p) => p.id === pack) ?? null : null;

  // Keep the address bar in step with the choice, so a refresh keeps it too.
  function choosePack(id: PackId | null) {
    setPack(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("pack", id); else url.searchParams.delete("pack");
    window.history.replaceState(null, "", url.toString());
  }

  function chooseIntent(value: "buy" | "sell" | "explore") {
    setIntent(value);
    if (value !== "sell") setPack(null);
    const url = new URL(window.location.href);
    url.searchParams.set("intent", value);
    url.searchParams.delete("next");
    if (value !== "sell") url.searchParams.delete("pack");
    window.history.replaceState(null, "", url.toString());
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = supabaseBrowser();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
            data: { onboarding_intent: intent, ...(intent === "sell" && pack ? { selected_pack: pack } : {}) },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(destination)}`,
          },
      });

      if (error) {
        setError(error.message || "Sign-up failed. Please try again.");
        return;
      }

      // When email confirmation is on, Supabase hides whether an email is already
      // registered by returning a user with no identities.
      if (data.user && data.user.identities && data.user.identities.length === 0) {
        setError("An account with this email already exists. Please sign in instead.");
        return;
      }

      setDone({ email: email.trim(), signedIn: !!data.session, pack: intent === "sell" ? pack : null, destination });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    const donePack = PACKS.find((p) => p.id === done.pack);
    return (
      <AuthShell eyebrow="Account created" title={done.signedIn ? "You're all set" : "Check your inbox"}>
        <div className={"mt-6 " + s.success} role="status">
          {done.signedIn ? (
            <p>Your VendorHub account is ready.</p>
          ) : (
            <p>
              We&apos;ve sent a link to <strong>{done.email}</strong>. Confirm your email, then sign in.
            </p>
          )}
          {donePack && (
            <p className="mt-2">
              We&apos;ve saved your choice of the <strong>{donePack.name} pack</strong>. Nothing is charged at sign-up.
            </p>
          )}
        </div>
        <Link href={done.signedIn ? done.destination : signInHref(done.destination)} className={"mt-6 " + s.button}>
          {done.signedIn ? "Continue to VendorHub" : "Go to sign in"}
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Get started"
      title="Create your free account"
      intro={
        chosen ? (
          <>
            You&apos;re signing up with the <strong className="text-slate-900">{chosen.name} pack</strong>.
          </>
        ) : (
          "One free account for buying and selling. No payment or card needed to join."
        )
      }
      headerLink={{ href: loginHref, label: "Sign in" }}
    >
      {/* ---------- Pack choice ---------- */}
      <fieldset className="mt-6" disabled={loading}>
          <legend className="text-sm font-bold">What would you like to do?</legend>
          <div className="mt-3 grid gap-2">
            {([ ["buy", "Buy a home"], ["sell", "Sell my home"], ["explore", "Just exploring"] ] as const).map(([value, label]) => (
              <label key={value} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 text-sm font-semibold has-[:checked]:border-sunday-purple has-[:checked]:bg-blue-50">
                <input type="radio" name="intent" checked={intent === value} onChange={() => chooseIntent(value)} className="accent-sunday-purple" />{label}
              </label>
            ))}
          </div>
      </fieldset>
        {intent === "sell" && <fieldset className="mt-6" disabled={loading}>
        <div className="flex items-baseline justify-between gap-3">
          <legend className="text-sm font-bold text-slate-900">Your pack</legend>
          <Link href="/pricing#packs" className={"text-xs " + s.link}>
            Compare packs
          </Link>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {PACKS.map((p) => {
            const on = p.id === pack;
            return (
              <label
                key={p.id}
                className={
                  "relative flex cursor-pointer flex-col items-center rounded-2xl border px-2 py-3 text-center transition focus-within:ring-4 focus-within:ring-sunday-purple/15 " +
                  (on
                    ? "border-sunday-purple bg-blue-50 shadow-sm"
                    : "border-slate-200 bg-white hover:border-slate-300")
                }
              >
                <input
                  type="radio"
                  name="pack"
                  value={p.id}
                  checked={on}
                  onChange={() => choosePack(p.id)}
                  className="sr-only"
                />
                <span className={"text-sm font-extrabold " + (on ? "text-sunday-purple" : "text-slate-900")}>
                  {p.name}
                </span>
                <span className="text-xs font-semibold text-slate-600">{nzd(p.upfront)}</span>
              </label>
            );
          })}
        </div>
        <p className={"mt-2 " + s.hint} aria-live="polite">
          {chosen
            ? `${nzd(chosen.upfront)} upfront + ${nzd(chosen.monthly)}/month while listed. First payment ${nzd(firstPayment(chosen))} incl. GST when you submit your listing. Nothing is charged at sign-up.`
            : "Optional. You can choose a pack later."}
        </p>
          <button type="button" onClick={() => choosePack(null)} className={"mt-3 text-sm " + s.link}>Choose a pack later</button>
      </fieldset>}

      {/* ---------- Account details ---------- */}
      <form onSubmit={submit} className="mt-6 grid gap-5 border-t border-slate-100 pt-6">
        <label className={s.label}>
          Email address
          <input
            type="email"
            className={s.input}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
            autoComplete="email"
            required
          />
        </label>

        <label className={s.label}>
          Password
          <input
            type={showPassword ? "text" : "password"}
            className={s.input}
            placeholder={"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError(null);
            }}
            autoComplete="new-password"
            required
            minLength={8}
          />
          <span className={s.hint}>At least 8 characters.</span>
        </label>

        <button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)} className={"text-left text-sm " + s.link}>{showPassword ? "Hide password" : "Show password"}</button>
        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className={s.button}>
          {loading ? "Creating\u2026" : "Create free account"}
        </button>

        <p className={s.footer}>
          Already have an account?{" "}
          <Link href={loginHref} className={s.link}>
            Sign in
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
