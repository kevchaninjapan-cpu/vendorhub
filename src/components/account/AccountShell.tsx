// Frame for every account page: side menu on the left (a scrolling row on phones), page on the right.
// The header with the VendorHub logo comes from the signed-in layout.
import Link from "next/link";
import AccountNavWithCount from "@/components/crm/AccountNavWithCount";

export default function AccountShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-7xl px-6 py-10">
      <div className="grid gap-8 lg:grid-cols-[230px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl bg-surface p-4 shadow-md">
            <p className="px-3 pt-1 text-xs font-bold tracking-widest text-slate-500">MY ACCOUNT</p>
            <AccountNavWithCount />
            <div className="mt-4 hidden border-t border-slate-200/70 px-3 pt-4 lg:block">
              <Link
                href="/"
                className="text-xs font-semibold text-slate-500 transition-colors hover:text-sunday-purple"
              >
                ← VendorHub home page
              </Link>
            </div>
          </div>
        </aside>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
