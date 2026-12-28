// src/components/SiteHeader.tsx
// Shared public header, used by the (site) pages and the listing pages.
import Link from "next/link";
import Logo from "@/components/Logo";
import SiteMobileMenu from "@/components/SiteMobileMenu";
import { NAV_LINKS } from "@/components/siteNav";

const navLink = "transition-colors hover:text-sunday-purple";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/60 bg-background/85 backdrop-blur-md">
      <div className="relative mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4">
        {/* Left: brand */}
        <Logo />

        {/* Centre nav (desktop). "/#..." so these links also work from listing pages */}
        <nav aria-label="Main" className="hidden items-center gap-7 text-sm font-semibold text-slate-700 lg:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={navLink}>
              {l.label}
            </Link>
          ))}
        </nav>

        {/* Right actions */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-4">
          <Link href="/signin" className={"hidden text-sm font-semibold text-slate-700 lg:inline " + navLink}>
            Sign in
          </Link>
          <Link
            href="/pricing#packs"
            className="inline-flex h-10 items-center whitespace-nowrap rounded-full bg-sunday-purple px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 sm:px-5"
          >
            <span className="min-[375px]:hidden">Start</span>
            <span className="hidden min-[375px]:inline">Start my sale</span>
          </Link>
          <SiteMobileMenu />
        </div>
      </div>
    </header>
  );
}
