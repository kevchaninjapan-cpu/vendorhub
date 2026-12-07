"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { requestDownload } from "@/lib/documents/actions";

export type DownloadAccess = "download" | "signin" | "verify";

// Sunday pill styles
const outlinePill =
  "inline-flex h-9 shrink-0 items-center rounded-full border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:border-sunday-purple hover:text-sunday-purple";
const solidPill =
  "inline-flex h-9 shrink-0 items-center rounded-full bg-sunday-purple px-4 text-xs font-bold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60";

export default function DocumentDownloadButton({
  documentId,
  access,
}: {
  documentId: string;
  access: DownloadAccess;
}) {
  const pathname = usePathname();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (access === "signin") {
    return (
      <Link href={`/signin?redirect=${encodeURIComponent(pathname)}`} className={outlinePill}>
        Sign in to download
      </Link>
    );
  }

  if (access === "verify") {
    return (
      <Link href="/account/verify" className={outlinePill}>
        Verify ID to download
      </Link>
    );
  }

  async function handleClick() {
    setBusy(true);
    setError(null);

    // Open the tab synchronously so popup blockers allow it.
    const win = window.open("about:blank", "_blank");
    if (win) win.opener = null;

    const res = await requestDownload(documentId);
    setBusy(false);

    if (!res.ok) {
      win?.close();
      setError(res.error);
      return;
    }
    if (win) win.location.href = res.data.url;
    else window.location.href = res.data.url;
  }

  return (
    <div className="flex flex-col items-end">
      <button type="button" onClick={handleClick} disabled={busy} className={solidPill}>
        {busy ? "Preparing…" : "Download"}
      </button>
      {error ? <p className="mt-1 max-w-xs text-right text-xs font-semibold text-red-600">{error}</p> : null}
    </div>
  );
}
