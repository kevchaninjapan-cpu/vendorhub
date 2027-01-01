import { notFound } from "next/navigation";
import PageHeader from "@/components/account/PageHeader";
import SaleManager from "@/components/crm/SaleManager";
import { getSale } from "@/lib/crm/sale-progress-server";
import { nzToday } from "@/lib/crm/sale-progress";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sale progress - VendorHub", robots: { index: false, follow: false } };

export default async function SalePage({ params }: { params: Promise<{ offer: string }> }) {
  const { offer } = await params;
  const { sale, today, failed } = await getSale(offer);

  if (failed) {
    return (
      <div className="max-w-4xl">
        <PageHeader back={{ href: "/account/sales", label: "Sale progress" }} eyebrow="Selling" title="Sale progress" />
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">
          This sale could not be loaded. If you have not yet applied the CRM F database script, do that first.
        </p>
      </div>
    );
  }
  if (!sale) notFound();

  return (
    <div className="max-w-4xl">
      <PageHeader back={{ href: "/account/sales", label: "Sale progress" }} eyebrow="Selling" title="Sale progress" description="Conditions, deposit, inspection and settlement for the offer you accepted." />
      <SaleManager sale={sale} today={today || nzToday()} />
    </div>
  );
}
