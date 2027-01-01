// src/components/pricing/firstPayment.ts
// What a seller pays when they submit a listing: the upfront fee plus the first month.
// Read from packs.ts so every page shows the same amount as Stripe checkout.
import { nzd, type Pack } from "./packs";

export const firstPayment = (p: Pack): number => p.upfront + p.monthly;

/** e.g. "First payment $1,619 incl. GST" */
export const firstPaymentText = (p: Pack): string => `First payment ${nzd(firstPayment(p))} incl. GST`;
