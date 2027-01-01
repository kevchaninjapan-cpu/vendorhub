"use client";
// Tabs shown on each of the seller's listing pages: Insights, Viewings, Documents, Location, Edit.
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function ListingTabs({ listingId }: { listingId: string }) {
  const pathname = usePathname();
  const base = `/account/listings/${listingId}`;
  const tabs = [
    { label: "Insights", href: `${base}/insights` },
    { label: "Viewings", href: `${base}/viewings` },
    { label: "Documents", href: `${base}/documents` },
    { label: "Information pack", href: `${base}/information-pack` },
    { label: "Location", href: `${base}/location` },
    { label: "Edit listing", href: `${base}/edit` },
  ];

  return (
    <nav
      aria-label="Listing"
      className="mb-8 inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-surface p-1 shadow-sm ring-1 ring-inset ring-slate-200"
    >
      {tabs.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={
              "whitespace-nowrap rounded-full px-4 py-2 text-sm font-bold transition " +
              (active ? "bg-sunday-purple text-white shadow-sm" : "text-slate-600 hover:text-sunday-purple")
            }
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
