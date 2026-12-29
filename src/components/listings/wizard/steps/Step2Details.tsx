"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { detailsStepSchema } from "@/lib/listings/schema";
import type { ListingDraft } from "@/types/marketplace";
import { field, label, notice, pillOutline, pillPrimary } from "@/components/account/styles";

type DetailsInput = z.input<typeof detailsStepSchema>;
type DetailsOutput = z.output<typeof detailsStepSchema>;

type Props = {
  draft: ListingDraft;
  busy: boolean;
  onBack: () => void;
  onNext: (v: Partial<ListingDraft>) => void;
};

const PROPERTY_TYPES: { value: string; label: string }[] = [
  { value: "house", label: "House" },
  { value: "apartment", label: "Apartment" },
  { value: "townhouse", label: "Townhouse" },
  { value: "unit", label: "Unit" },
  { value: "section", label: "Section" },
  { value: "lifestyle", label: "Lifestyle" },
  { value: "other", label: "Other" },
];

export function Step2Details({ draft, busy, onBack, onNext }: Props) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitted },
  } = useForm<DetailsInput, unknown, DetailsOutput>({
    resolver: zodResolver(detailsStepSchema),
    defaultValues: {
      pack_tier: draft.pack_tier ?? "starter",
      property_type: draft.property_type ?? "house",
      bedrooms: draft.bedrooms ?? 3,
      bathrooms: draft.bathrooms ?? 1,
      parking: draft.parking ?? 1,
      floor_area_sqm: draft.floor_area_sqm ?? undefined,
      land_area_sqm: draft.land_area_sqm ?? undefined,
      year_built: draft.year_built ?? undefined,
      chattels: (draft.chattels ?? []) as any,
      headline: draft.headline ?? "",
      description: draft.description ?? "",
      method_of_sale: draft.method_of_sale ?? "asking_price",
      asking_price: draft.asking_price ?? undefined,
      price_text: draft.price_text ?? undefined,
      tender_close_at: draft.tender_close_at ?? undefined,
      beo_amount: draft.beo_amount ?? undefined,
    },
  });

  const method = watch("method_of_sale");

  // Pretty-printed list of all visible validation errors
  const errorList = Object.entries(errors)
    .map(([fieldName, err]) => ({
      field: fieldName,
      message: (err as any)?.message ?? "Invalid value",
    }))
    .filter((e) => !!e.message);

  return (
    <form
      className="space-y-6 rounded-2xl bg-surface p-6 shadow-md sm:p-8"
      onSubmit={handleSubmit(
        (v) =>
          onNext({
            ...v,
            chattels:
              typeof (v as any).chattels === "string"
                ? ((v as any).chattels as string)
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean)
                : v.chattels,
          }),
        (errs) => {
          // eslint-disable-next-line no-console
          console.warn("[Step2Details] form invalid:", errs);
        }
      )}
    >
      <header>
        <p className="text-xs font-bold tracking-widest text-sunday-purple">STEP 2 OF 5</p>
        <h2 className="mt-1 text-2xl">Property details</h2>
      </header>

      {/* Visible error summary so users know why Continue is rejected */}
      {isSubmitted && errorList.length > 0 && (
        <div className={notice.error}>
          <p className="font-bold">Please fix the following before continuing:</p>
          <ul className="ml-4 mt-2 list-disc space-y-0.5">
            {errorList.map((e) => (
              <li key={e.field}>
                <strong className="capitalize">{e.field.replace(/_/g, " ")}:</strong> {e.message}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-5 md:grid-cols-3">
        <Field label="Pack" error={errors.pack_tier?.message}>
          <select {...register("pack_tier")} className={field}>
            <option value="starter">Starter</option>
            <option value="pro">Pro</option>
            <option value="elite">Elite</option>
          </select>
        </Field>

        <Field label="Property type" error={errors.property_type?.message}>
          <select {...register("property_type")} className={field}>
            {PROPERTY_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Year built" error={errors.year_built?.message}>
          <input type="number" {...register("year_built")} className={field} />
        </Field>

        <Field label="Bedrooms" error={errors.bedrooms?.message}>
          <input type="number" {...register("bedrooms")} className={field} />
        </Field>
        <Field label="Bathrooms" error={errors.bathrooms?.message}>
          <input type="number" {...register("bathrooms")} className={field} />
        </Field>
        <Field label="Parking" error={errors.parking?.message}>
          <input type="number" {...register("parking")} className={field} />
        </Field>

        <Field label="Floor area (m²)" error={errors.floor_area_sqm?.message}>
          <input type="number" step="0.1" {...register("floor_area_sqm")} className={field} />
        </Field>
        <Field label="Land area (m²)" error={errors.land_area_sqm?.message}>
          <input type="number" step="0.1" {...register("land_area_sqm")} className={field} />
        </Field>

        <Field label="Method of sale" error={errors.method_of_sale?.message}>
          <select {...register("method_of_sale")} className={field}>
            <option value="asking_price">Asking price</option>
            <option value="negotiation">Price by negotiation</option>
            <option value="tender">Tender</option>
            <option value="beo">Buyer enquiry over (BEO)</option>
          </select>
        </Field>

        {method === "asking_price" && (
          <Field label="Asking price (NZD)" error={errors.asking_price?.message}>
            <input type="number" {...register("asking_price")} className={field} />
          </Field>
        )}
        {method === "negotiation" && (
          <Field label="Price text" error={errors.price_text?.message}>
            <input {...register("price_text")} className={field} placeholder="e.g. Offers over $1,200,000" />
          </Field>
        )}
        {method === "tender" && (
          <Field label="Tender close" error={errors.tender_close_at?.message}>
            <input type="datetime-local" {...register("tender_close_at")} className={field} />
          </Field>
        )}
        {method === "beo" && (
          <Field label="BEO amount" error={errors.beo_amount?.message}>
            <input type="number" {...register("beo_amount")} className={field} />
          </Field>
        )}
      </div>

      <Field label="Headline" error={errors.headline?.message}>
        <input {...register("headline")} className={field} placeholder="Sunny family home in central Ellerslie" />
      </Field>

      <Field label="Description (at least 50 characters)" error={errors.description?.message}>
        <textarea {...register("description")} className={field + " min-h-[160px] resize-y leading-relaxed"} />
      </Field>

      <Field label="Chattels (separated by commas)" error={(errors as any).chattels?.message}>
        <input
          defaultValue={(draft.chattels ?? []).join(", ")}
          {...register("chattels" as any)}
          className={field}
          placeholder="dishwasher, heat pump, blinds"
        />
      </Field>

      <div className="flex justify-between border-t border-slate-200/70 pt-5">
        <button type="button" onClick={onBack} className={pillOutline}>
          ← Back
        </button>
        <button type="submit" disabled={busy} className={pillPrimary}>
          Continue →
        </button>
      </div>
    </form>
  );
}

function Field({ label: text, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className={label}>{text}</span>
      {children}
      {error && <span className="mt-1 block text-xs font-semibold text-red-600">{error}</span>}
    </label>
  );
}
