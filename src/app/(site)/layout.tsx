// app/(site)/layout.tsx
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export default function SiteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background text-slate-900">
      <SiteHeader />
      {children}
      <SiteFooter />
    </div>
  );
}
