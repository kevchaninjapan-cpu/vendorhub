export const services = [
 { id: "listing", name: "Listing concierge" },
 { id: "social", name: "Social media advertising concierge" },
 { id: "photos", name: "Professional photo bundle" },
] as const;
export type MarketingPlan = { services: string[]; budget: number };
export function normalisePlan(value: unknown): MarketingPlan {
 const p = value as Partial<MarketingPlan> | null;
 const budget = p?.budget ?? 0;
 if (typeof budget !== "number" || !Number.isInteger(budget) || budget < 0 || budget > 100000) throw new Error("Enter a whole-dollar budget between 0 and 100000.");
 const ids = Array.isArray(p?.services) ? p.services : [];
 return { budget, services: services.filter(s => ids.includes(s.id)).map(s => s.id) };
}
export function estimatePlan(upfront: number, monthly: number, plan: MarketingPlan) {
 return { firstPayment: upfront + monthly, plannedSubtotal: upfront + monthly + plan.budget, quoteRequired: plan.services.length > 0 };
}

