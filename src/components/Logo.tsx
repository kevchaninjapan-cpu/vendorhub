// src/components/Logo.tsx
import Link from "next/link";

type LogoProps = {
  href?: string;
  className?: string;
};

export default function Logo({ href = "/", className = "" }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label="VendorHub home"
      className={
        "inline-flex items-center text-xl font-extrabold tracking-tight text-slate-900 " +
        className
      }
    >
      Vendor
      <span className="ml-0.5 rounded-sm bg-sunday-purple px-2 py-0.5 text-white">
        Hub
      </span>
    </Link>
  );
}
