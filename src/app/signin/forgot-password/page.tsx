"use client";

// src/app/signin/forgot-password/page.tsx
import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import AuthShell from "@/components/auth/AuthShell";
import { authStyles as s } from "@/components/auth/authStyles";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const supabase = createClient();

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        // Uses the current address: localhost:3000 in development, the live site in production
        redirectTo: `${window.location.origin}/auth/callback?next=/signin/reset-password`,
      });

      if (error) {
        setError(error.message);
        return;
      }

      setSent(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Password reset"
      title="Reset your password"
      intro="Enter your email and we'll send you a link to reset your password."
      headerLink={{ href: "/signin", label: "Sign in" }}
    >
      {sent ? (
        <div className="mt-8">
          <div className={s.success} role="status">
            Password reset email sent. Check your inbox and follow the link to reset your password.
          </div>
          <Link href="/signin" className={"mt-6 " + s.button}>
            Back to sign in
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 grid gap-5">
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

          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className={s.button}>
            {loading ? "Sending\u2026" : "Send reset link"}
          </button>

          <p className={s.footer}>
            Remembered it?{" "}
            <Link href="/signin" className={s.link}>
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
