"use client";

// src/app/signin/page.tsx
import Link from "next/link";
import { safeRedirect } from "@/lib/security/safe-redirect";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import AuthShell from "@/components/auth/AuthShell";
import { authStyles as s } from "@/components/auth/authStyles";

// The one sign-in page. Other sign-in addresses (/auth/sign-in, /sign-in)
// redirect here and keep their ?redirect= or ?next= value.

// Only allow addresses on VendorHub, so a crafted link can't send someone to
// another website after they sign in.
const safeNext = (value: string | null) => safeRedirect(value, "/account", ["/signin", "/auth/sign-in", "/sign-in"]);

export default function SignInPage() {
  return (
    <Suspense fallback={<main className="min-h-screen bg-background" />}>
      <SignInForm />
    </Suspense>
  );
}

function SignInForm() {
  const params = useSearchParams();
  const next = safeNext(params.get("redirect") ?? params.get("next"));

  const signUpHref = "/auth/sign-up?next=" + encodeURIComponent(next);
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(params.get("error") === "invalid_link" ? "Your confirmation link is invalid or expired. Try signing in or request a new confirmation email." : null);

  const [resendNotice, setResendNotice] = useState("");
  const resend = async () => {
    if (!email.trim()) { setResendNotice("Enter your email address first."); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/resend-confirmation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, next }) });
      setResendNotice(res.ok ? "If confirmation is needed, check your inbox for a new email." : "Unable to request a link. Please try again later.");
    } catch { setResendNotice("Unable to request a link. Please try again later."); }
    finally { setLoading(false); }
  };
  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "Sign in failed. Please check your email and password.");
        return;
      }

      window.location.href = next;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      intro="Sign in to your VendorHub account to continue."
      headerLink={{ href: signUpHref, label: "Create account" }}
    >
      <form onSubmit={handleSignIn} className="mt-8 grid gap-5">
        <label className={s.label}>
          Email address
          <input
            type="email"
            className={s.input}
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
          />
        </label>

        <label className={s.label}>
          Password
          <input
            type={showPassword ? "text" : "password"}
            className={s.input}
            placeholder={"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
        </label>

        <div className="-mt-2 flex justify-end">
          <Link href="/signin/forgot-password" className={"text-xs " + s.link}>
            Forgot password?
          </Link>
        </div>

        <button type="button" aria-pressed={showPassword} onClick={() => setShowPassword(v => !v)} className={"text-left text-sm " + s.link}>{showPassword ? "Hide password" : "Show password"}</button>
        <button type="button" disabled={loading} onClick={resend} className={s.link}>Resend confirmation email</button>
        <p role="status" className={s.hint}>{resendNotice}</p>
        {error && (
          <p className={s.error} role="alert">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading} className={s.button}>
          {loading ? "Signing in\u2026" : "Sign in"}
        </button>

        <p className={s.footer}>
          Don&apos;t have an account?{" "}
          <Link href={signUpHref} className={s.link}>
            Create a free account
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
