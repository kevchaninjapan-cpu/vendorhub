"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "@/components/Logo";

export default function AuthHeader({ unreadMessages = 0 }: { unreadMessages?: number }) {
  const pathname = usePathname();

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  const navClass = (active: boolean) =>
    "text-sm font-semibold transition-colors hover:text-sunday-purple " +
    (active ? "text-sunday-purple" : "text-slate-600");

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        {/* Left: Brand */}
        <Logo />

        {/* Right: Nav links */}
        <nav className="flex items-center gap-6">
          <Link href="/account/listings" className={navClass(isActive("/account/listings"))}>
            My listings
          </Link>

          <Link
            href="/account/messages"
            className={navClass(isActive("/account/messages")) + " flex items-center gap-1.5"}
          >
            Messages
            {unreadMessages > 0 ? (
              <span className="rounded-full bg-sunday-peach px-1.5 py-0.5 text-[10px] font-bold leading-none text-sunday-ink">
                {unreadMessages > 99 ? "99+" : unreadMessages}
              </span>
            ) : null}
          </Link>

          <Link href="/account" className={navClass(pathname === "/account")}>
            My account
          </Link>
        </nav>
      </div>
    </header>
  );
}
