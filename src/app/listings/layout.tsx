// app/listings/layout.tsx
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

// Adds the shared header and footer (copyright, terms and the LINZ credit) to listing pages.
export default function ListingsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-slate-900">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
