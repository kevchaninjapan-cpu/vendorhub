"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { label: "Overview", href: "/account" },
  { label: "My listings", href: "/account/listings" },
  { label: "Buyer pipeline", href: "/account/pipeline" },
  { label: "Offers", href: "/account/offers" },
  { label: "Messages", href: "/account/messages" },
  { label: "Saved homes", href: "/account/saved" },
  { label: "Alerts", href: "/account/alerts" },
  { label: "E-valuation", href: "/account/valuation" },
  { label: "Verification", href: "/account/verify" },
];

export default function AccountNav() {
  const pathname = usePathname();

  // "Overview" only matches exactly. The others also match their sub-pages.
  const isActive = (href: string) =>
    href === "/account" ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  return (
    <nav aria-label="Account" className="mt-3 flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
      {LINKS.map((item) => {
        const active = isActive(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={
              "whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition " +
              (active
                ? "bg-blue-50 text-sunday-purple"
                : "text-slate-600 hover:bg-slate-50 hover:text-sunday-purple")
            }
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
