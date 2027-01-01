"use client";

// src/app/signin/reset-password/page.tsx
import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import AuthShell from "@/components/auth/AuthShell";
import { authStyles as s } from "@/components/auth/authStyles";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setReady(true);
      } else {
        setError("Invalid or expired reset link. Please request a new one.");
      }
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password }) });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "Unable to reset your password. Please try again.");
        return;
      }
      router.push("/account");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Unexpected error.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Password reset"
      title="Set a new password"
      intro="Choose a strong password for your VendorHub account."
      headerLink={{ href: "/signin", label: "Sign in" }}
    >
      {error && !ready && (
        <div className={"mt-8 " + s.error} role="alert">
          {error}{" "}
          <Link href="/signin/forgot-password" className="font-bold underline">
            Request a new link.
          </Link>
        </div>
      )}

      {!ready && !error && (
        <div className={"mt-8 " + s.waiting} role="status">
          Checking your reset link&hellip;
        </div>
      )}

      {ready && (
        <form onSubmit={handleSubmit} className="mt-8 grid gap-5">
          <label className={s.label}>
            New password
            <input
              type="password"
              className={s.input}
              placeholder={"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
            <span className={s.hint}>At least 8 characters. Use a unique, preferably longer password.</span>
          </label>

          <label className={s.label}>
            Confirm new password
            <input
              type="password"
              className={s.input}
              placeholder={"\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022"}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              minLength={8}
              autoComplete="new-password"
            />
          </label>

          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}

          <button type="submit" disabled={loading} className={s.button}>
            {loading ? "Saving\u2026" : "Set new password"}
          </button>

          <p className={s.footer}>
            <Link href="/signin" className={s.link}>
              Back to sign in
            </Link>
          </p>
        </form>
      )}
    </AuthShell>
  );
}
