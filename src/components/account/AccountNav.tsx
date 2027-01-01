"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Grouped menu. On phones the groups become one row you can scroll sideways.
const GROUPS: { title: string | null; links: { label: string; href: string }[] }[] = [
  { title: null, links: [{ label: "Overview", href: "/account" }] },
  {
    title: "Buying",
    links: [
      { label: "Saved homes", href: "/account/saved" },
      { label: "Alerts", href: "/account/alerts" },
      { label: "My viewings", href: "/account/viewings" },
    ],
  },
  {
    title: "Selling",
    links: [
      { label: "My listings", href: "/account/listings" },
      { label: "Buyer pipeline", href: "/account/pipeline" },
      { label: "Buyer contacts", href: "/account/contacts" },
      { label: "Recommended actions", href: "/account/actions" },
      { label: "Marketing performance", href: "/account/marketing" },
        { label: "Sale progress", href: "/account/sales" },
      { label: "E-valuation", href: "/account/valuation" },
    ],
  },
  {
    title: "Offers and messages",
    links: [
      { label: "Offers", href: "/account/offers" },
      { label: "Messages", href: "/account/messages" },
    ],
  },
  { title: "Account", links: [{ label: "Verification", href: "/account/verify" }] },
];

export default function AccountNav({ actionsCount = 0 }: { actionsCount?: number }) {
  const pathname = usePathname();

  // "Overview" only matches exactly. The others also match their sub-pages.
  const isActive = (href: string) =>
    href === "/account" ? pathname === href : pathname === href || pathname.startsWith(href + "/");

  return (
    <nav aria-label="Account" className="mt-3 flex gap-1 overflow-x-auto pb-1 lg:flex-col lg:gap-0 lg:overflow-visible lg:pb-0">
      {GROUPS.map((g, gi) => (
        <div key={g.title ?? "top"} className="contents lg:flex lg:flex-col lg:gap-1">
          {g.title ? (
            <p className={"hidden px-3 text-xs font-bold tracking-widest text-slate-500 lg:block " + (gi > 0 ? "mt-4" : "")}>
              {g.title.toUpperCase()}
            </p>
          ) : null}
          {g.links.map((item) => {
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
                {item.href === "/account/actions" && actionsCount > 0 ? (
                  <span className="ml-2 rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">
                    {actionsCount}
                    <span className="sr-only"> waiting for you</span>
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
