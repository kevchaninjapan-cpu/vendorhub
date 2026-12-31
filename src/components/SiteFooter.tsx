import Link from "next/link";
import Logo from "@/components/Logo";

// Shared site footer. The LINZ credit is required by the CC BY 4.0 licence
// for the suburb boundary data.

const COLUMNS = [
  {
    title: "SELL",
    links: [
      { href: "/#how-it-works", label: "How it works" },
      { href: "/pricing", label: "Pricing" },
      { href: "/valuation", label: "Free valuation" },
      { href: "/compare", label: "Agent vs VendorHub" },
    ],
  },
  {
    title: "BUY",
    links: [
      { href: "/buy", label: "Browse homes" },
        { href: "/buying", label: "How buying works" },
        { href: "/buying/making-an-offer", label: "Making an offer" },
      { href: "/help#buying", label: "Buying questions" },
    ],
  },
  {
    title: "VENDORHUB",
    links: [
      { href: "/help", label: "Help centre" },
      { href: "/safety", label: "Safety" },
      { href: "/contact", label: "Contact" },
      { href: "/privacy", label: "Privacy" },
      { href: "/terms", label: "Terms" },
    ],
  },
];

export default function SiteFooter() {
  const year = new Date().getFullYear();
  const linkClass = "text-slate-700 transition-colors hover:text-sunday-purple";

  return (
    <footer className="mt-32 border-t border-slate-200/70 bg-surface">
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="flex flex-col gap-10 lg:flex-row lg:items-start lg:justify-between">
          {/* Brand */}
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-sm text-slate-600">
              Sell your home privately, with the tools and support to do it well.
            </p>
          </div>

          {/* Links */}
          <div className="grid grid-cols-2 gap-x-12 gap-y-10 text-sm sm:grid-cols-3">
            {COLUMNS.map((col) => (
              <div key={col.title} className="flex flex-col gap-3">
                <p className="text-xs font-bold tracking-widest text-slate-500">{col.title}</p>
                {col.links.map((l) => (
                  <Link key={l.href} href={l.href} className={linkClass}>
                    {l.label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-slate-200/70 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {year} VendorHub. All rights reserved.</p>
          <p>
            Suburb boundaries &copy; Toit&#363; Te Whenua Land Information New Zealand, licensed under CC BY 4.0.
          </p>
        </div>
      </div>
    </footer>
  );
}
