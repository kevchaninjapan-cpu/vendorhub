import Link from "next/link";
import Logo from "@/components/Logo";

// Shared site footer. The LINZ credit is required by the CC BY 4.0 licence
// for the suburb boundary data.
export default function SiteFooter() {
  const year = new Date().getFullYear();

  const linkClass = "transition-colors hover:text-sunday-purple";

  return (
    <footer className="mt-32 border-t border-slate-200/70 bg-surface">
      <div className="mx-auto max-w-7xl px-6 py-14">
        <div className="flex flex-col gap-10 sm:flex-row sm:items-start sm:justify-between">
          {/* Brand */}
          <div className="max-w-xs">
            <Logo />
            <p className="mt-3 text-sm text-slate-600">
              Sell your home privately, with the tools and support to do it well.
            </p>
          </div>

          {/* Links */}
          <div className="grid grid-cols-2 gap-x-16 gap-y-3 text-sm">
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold tracking-widest text-slate-500">SELL</p>
              <Link href="/#how-it-works" className={"text-slate-700 " + linkClass}>
                How it works
              </Link>
              <Link href="/pricing" className={"text-slate-700 " + linkClass}>
                Pricing
              </Link>
            </div>
            <div className="flex flex-col gap-3">
              <p className="text-xs font-bold tracking-widest text-slate-500">VENDORHUB</p>
              <Link href="/contact" className={"text-slate-700 " + linkClass}>
                Contact
              </Link>
              <Link href="/privacy" className={"text-slate-700 " + linkClass}>
                Privacy
              </Link>
              <Link href="/terms" className={"text-slate-700 " + linkClass}>
                Terms
              </Link>
            </div>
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
