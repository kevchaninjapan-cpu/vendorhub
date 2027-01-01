"use client";

import type { ListingDraft } from "@/types/marketplace";
import { notice, pillOutline, pillPrimary } from "@/components/account/styles";
import MarketingPlan from "../MarketingPlan";
import { PACKS, nzd } from "@/components/pricing/packs";

type Props = {
  draft: ListingDraft;
  busy: boolean;
  onBack: () => void;
  onSubmit: () => void;
};

const SALE_METHOD: Record<string, string> = {
  asking_price: "Asking price",
  negotiation: "Price by negotiation",
  tender: "Tender",
  beo: "Buyer enquiry over (BEO)",
};

export function Step5Review({ draft, busy, onBack, onSubmit }: Props) {
  const d = draft.disclosures ?? {};
  const pack = PACKS.find((p) => p.id === draft.pack_tier);
  const readyToBuy = !!d.lim_provided && !!d.title_provided && !!d.weathertightness_disclosed;

  // Sanity-check which fields are missing so users see what to go fix
  const missing: { step: string; field: string }[] = [];
  if (!draft.formatted_address) missing.push({ step: "1", field: "Address" });
  if (!draft.property_type) missing.push({ step: "2", field: "Property type" });
  if (draft.bedrooms == null) missing.push({ step: "2", field: "Bedrooms" });
  if (draft.bathrooms == null) missing.push({ step: "2", field: "Bathrooms" });
  if (!draft.headline) missing.push({ step: "2", field: "Headline" });
  if (!draft.description) missing.push({ step: "2", field: "Description" });
  if (!draft.method_of_sale) missing.push({ step: "2", field: "Method of sale" });

  return (
    <section className="space-y-6 rounded-2xl bg-surface p-6 shadow-md sm:p-8">
      <header>
        <p className="text-xs font-bold tracking-widest text-sunday-purple">STEP 5 OF 5</p>
        <h2 className="mt-1 text-2xl">Review</h2>
      </header>

      {missing.length > 0 && (
        <div className={notice.warning}>
          <p className="font-bold">⚠ Your draft is missing some details</p>
          <ul className="ml-4 mt-2 list-disc">
            {missing.map((m, i) => (
              <li key={i}>
                <strong>Step {m.step}:</strong> {m.field}
              </li>
            ))}
          </ul>
          <p className="mt-2">Go back through the steps to fill these in before submitting.</p>
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Address">
          <p className="font-bold text-slate-900">{draft.formatted_address ?? "—"}</p>
          <p className="text-slate-600">
            {[draft.suburb, draft.region, draft.postcode].filter(Boolean).join(" · ") || "—"}
          </p>
        </Card>

        <Card title="Sale">
          <p>
            Method:{" "}
            <strong>{draft.method_of_sale ? SALE_METHOD[draft.method_of_sale] ?? draft.method_of_sale : "—"}</strong>
          </p>
          {draft.asking_price != null && (
            <p>
              Asking: <strong>${draft.asking_price.toLocaleString("en-NZ")}</strong>
            </p>
          )}
          {draft.price_text && <p>{draft.price_text}</p>}
          {draft.tender_close_at && (
            <p>
              Tender closes:{" "}
              {new Date(draft.tender_close_at).toLocaleString("en-NZ", { timeZone: "Pacific/Auckland" })}
            </p>
          )}
          {draft.beo_amount != null && <p>BEO: ${draft.beo_amount.toLocaleString("en-NZ")}</p>}
        </Card>

        <Card title="Property">
          <p className="font-semibold text-slate-900">
            {[
              draft.bedrooms != null ? `${draft.bedrooms} bed` : null,
              draft.bathrooms != null ? `${draft.bathrooms} bath` : null,
              draft.parking != null ? `${draft.parking} parking` : null,
            ]
              .filter(Boolean)
              .join(" · ") || "—"}
          </p>
          {draft.property_type && <p className="capitalize">Type: {draft.property_type}</p>}
          {draft.floor_area_sqm != null && <p>Floor: {draft.floor_area_sqm} m²</p>}
          {draft.land_area_sqm != null && <p>Land: {draft.land_area_sqm} m²</p>}
          {draft.year_built != null && <p>Built: {draft.year_built}</p>}
        </Card>

        <Card title="Disclosures">
          <ul className="space-y-1">
            <Tick on={!!d.lim_provided} text="LIM" />
            <Tick on={!!d.title_provided} text="Title" />
            <Tick on={!!d.weathertightness_disclosed} text="Weathertightness disclosed" />
            <Tick on={!!d.unconsented_works} text="Unconsented works" />
            <Tick on={!!d.building_report_provided} text="Building report" />
          </ul>
          <p
            className={
              "mt-3 rounded-xl px-3 py-2 text-xs font-bold " +
              (readyToBuy ? "bg-emerald-50 text-emerald-700" : "bg-sunday-butter text-slate-800")
            }
          >
            {readyToBuy
              ? "✓ Ticks done. The badge also needs your documents prepared on the Information pack tab."
              : "See the Information pack tab for everything the Ready to buy badge needs."}
          </p>
        </Card>

        {draft.headline && (
          <Card title="Headline">
            <p className="font-bold text-slate-900">{draft.headline}</p>
          </Card>
        )}

        {draft.description && (
          <Card title="Description">
            <p className="whitespace-pre-wrap leading-relaxed">{draft.description}</p>
          </Card>
        )}
      </div>

      {draft.id && pack && <MarketingPlan key={draft.id + pack.id} listingId={draft.id} pack={pack} />}
      <div className={notice.info}>
        {pack && (
          <>
            Next, you&apos;ll pay securely with Stripe: <strong>{nzd(pack.upfront + pack.monthly)}</strong> today
            ({pack.name} pack {nzd(pack.upfront)} plus your first month), then {nzd(pack.monthly)} a month until your
            listing remains active. All package prices include GST.{" "}
          </>
        )}
        Your listing then goes to <strong>review</strong>. A VendorHub team member will check and publish it,
        usually within one business day. Optional marketing requests are not included in this checkout.
      </div>

      <div className="flex justify-between border-t border-slate-200/70 pt-5">
        <button type="button" onClick={onBack} className={pillOutline}>
          ← Back
        </button>
        <button onClick={onSubmit} disabled={busy || missing.length > 0} className={pillPrimary}>
          {missing.length > 0
            ? `Complete ${missing.length} more field${missing.length === 1 ? "" : "s"}`
            : "Pay and submit"}
        </button>
      </div>
    </section>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-5 text-sm text-slate-700">
      <h3 className="mb-2 text-xs font-bold uppercase tracking-widest text-slate-500">{title}</h3>
      {children}
    </div>
  );
}

function Tick({ on, text }: { on: boolean; text: string }) {
  return (
    <li className="flex items-center gap-2">
      <span
        aria-hidden="true"
        className={
          "flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold " +
          (on ? "bg-blue-50 text-sunday-purple" : "bg-slate-200 text-slate-400")
        }
      >
        {on ? "✓" : "–"}
      </span>
      <span className={on ? "text-slate-800" : "text-slate-500"}>
        {text}
        <span className="sr-only">{on ? ": yes" : ": no"}</span>
      </span>
    </li>
  );
}
