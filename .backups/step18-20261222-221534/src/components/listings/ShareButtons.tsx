"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";

// Share a listing. Uses the device's share sheet where there is one (most
// phones), otherwise shows the usual social links. Only the public listing
// address and title are shared.

const SITE = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");

type Props = { title: string };

export default function ShareButtons({ title }: Props) {
  const pathname = usePathname();
  const [url, setUrl] = useState(SITE ? SITE + pathname : "");
  const [canNative, setCanNative] = useState(false);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!SITE) setUrl(window.location.origin + pathname);
    setCanNative(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, [pathname]);

  const text = `${title} - for sale on VendorHub`;
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(text);

  const links = [
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(text + " " + url)}` },
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: "X", href: `https://twitter.com/intent/tweet?url=${u}&text=${t}` },
    { label: "Email", href: `mailto:?subject=${t}&body=${encodeURIComponent("Thought you'd like this home:\n\n" + url)}` },
  ];

  async function shareNative() {
    try {
      await navigator.share({ title: text, url });
    } catch {
      /* cancelled by the user */
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  const btn =
    "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50";

  if (!url) return null;

  return (
    <div className="relative inline-block">
      {canNative ? (
        <button type="button" onClick={shareNative} className={btn}>
          Share
        </button>
      ) : (
        <button type="button" onClick={() => setOpen((v) => !v)} className={btn} aria-expanded={open}>
          Share
        </button>
      )}

      {open && !canNative ? (
        <div className="absolute right-0 z-20 mt-2 w-48 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
          {links.map((l) => (
            <a
              key={l.label}
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="block rounded-md px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              onClick={() => setOpen(false)}
            >
              {l.label}
            </a>
          ))}
          <button
            type="button"
            onClick={copy}
            className="block w-full rounded-md px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50"
          >
            {copied ? "Link copied" : "Copy link"}
          </button>
        </div>
      ) : null}
    </div>
  );
}