"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { pillOutline } from "./styles";

export default function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await fetch("/api/auth/sign-out", { method: "POST" });
      router.push("/");
    } finally {
      setBusy(false);
    }
  };

  return (
    <button type="button" onClick={handleSignOut} disabled={busy} className={pillOutline}>
      {busy ? "Signing out…" : "Sign out"}
    </button>
  );
}
