"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { disclosuresStepSchema } from "@/lib/listings/schema";
import type { ListingDraft } from "@/types/marketplace";
import { checkCard, field, label, pillOutline, pillPrimary } from "@/components/account/styles";

type DisclosuresInput = z.input<typeof disclosuresStepSchema>;
type DisclosuresOutput = z.output<typeof disclosuresStepSchema>;

type Props = {
  draft: ListingDraft;
  busy: boolean;
  onBack: () => void;
  onNext: (v: Partial<ListingDraft>) => void;
};

export function Step4Disclosures({ draft, busy, onBack, onNext }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DisclosuresInput, unknown, DisclosuresOutput>({
    resolver: zodResolver(disclosuresStepSchema),
    defaultValues: {
      disclosures: draft.disclosures ?? {},
      acknowledgements: {
        rea_disclaimer_accepted: false,
        accurate_info_confirmed: false,
      },
    },
  });

  return (
    <form
      className="space-y-6 rounded-2xl bg-surface p-6 shadow-md sm:p-8"
      onSubmit={handleSubmit((v) => onNext({ disclosures: v.disclosures }))}
    >
      <header>
        <p className="text-xs font-bold tracking-widest text-sunday-purple">STEP 4 OF 5</p>
        <h2 className="mt-1 text-2xl">Disclosures</h2>
        <p className="mt-2 rounded-xl bg-sunday-mint px-4 py-3 text-sm text-slate-700">
          The <strong>Ready to buy</strong> badge shows buyers that the essential property documents and disclosures are prepared. It needs a reviewed LIM, title, building report and council file, and a verified seller. It is not a guarantee of property condition.
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        <Check label="LIM report available" {...register("disclosures.lim_provided")} />
        <Check label="Title attached" {...register("disclosures.title_provided")} />
        <Check label="Weathertightness disclosed" {...register("disclosures.weathertightness_disclosed")} />
        <Check label="Unconsented works present" {...register("disclosures.unconsented_works")} />
        <Check
          label="Building report attached (optional)"
          {...register("disclosures.building_report_provided")}
        />
      </div>

      <label className="block">
        <span className={label}>Additional notes</span>
        <textarea {...register("disclosures.notes")} className={field + " min-h-[80px] resize-y"} />
      </label>

      <div className="space-y-3 rounded-2xl bg-slate-50 p-5">
        <p className="text-sm font-bold text-slate-900">Before you continue</p>
        <Check
          label="I acknowledge the REA Act disclaimer. VendorHub is a marketplace, not a licensed agency."
          {...register("acknowledgements.rea_disclaimer_accepted")}
        />
        {errors.acknowledgements?.rea_disclaimer_accepted && (
          <p className="text-xs font-semibold text-red-600">{errors.acknowledgements.rea_disclaimer_accepted.message}</p>
        )}
        <Check
          label="I confirm the listing details are accurate and up to date."
          {...register("acknowledgements.accurate_info_confirmed")}
        />
        {errors.acknowledgements?.accurate_info_confirmed && (
          <p className="text-xs font-semibold text-red-600">{errors.acknowledgements.accurate_info_confirmed.message}</p>
        )}
      </div>

      <div className="flex justify-between border-t border-slate-200/70 pt-5">
        <button type="button" onClick={onBack} className={pillOutline}>
          ← Back
        </button>
        <button disabled={busy} className={pillPrimary}>
          Continue →
        </button>
      </div>
    </form>
  );
}

// The card highlights itself when ticked (see checkCard in styles.ts)
function Check({ label: text, ...rest }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={checkCard}>
      <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-sunday-purple" {...rest} />
      <span className="font-semibold text-slate-800">{text}</span>
    </label>
  );
}
