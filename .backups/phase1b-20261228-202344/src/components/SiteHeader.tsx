// src/components/SiteHeader.tsx
// Shared public header, used by the (site) pages and the listing pages.
import Link from "next/link";
import Logo from "@/components/Logo";

const navLink = "transition-colors hover:text-sunday-purple";

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        {/* Left: Brand */}
        <Logo />

        {/* Centre nav. "/#..." so these links also work from listing pages */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-700">
          <Link href="/#features" className={navLink}>
            What is Vendorhub?
          </Link>
          <Link href="/#how-it-works" className={navLink}>
            How it works
          </Link>
          <Link href="/pricing" className={navLink}>
            Pricing
          </Link>
        </nav>

        {/* Right actions */}
        <div className="flex items-center gap-4">
          <Link href="/signin" className={"text-sm font-semibold text-slate-700 " + navLink}>
            Sign in
          </Link>
          <Link
            href="/auth/sign-up"
            className="rounded-full bg-sunday-purple px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700"
          >
            Create an account
          </Link>
        </div>
      </div>
    </header>
  );
}
