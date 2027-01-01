"use client";
import { useEffect, useState } from "react";
import { COMPARE_GROUPS, nzd, type Pack } from "@/components/pricing/packs";
import { services, normalisePlan, estimatePlan, type MarketingPlan as Plan } from "@/lib/listings/marketing-plan";
import { loadMarketingPlan, saveMarketingPlan } from "@/lib/listings/marketing-actions";
export default function MarketingPlan({ listingId, pack }: { listingId: string; pack: Pack }) {
 const [plan, setPlan] = useState<Plan>({ services: [], budget: 0 });
 const [ready, setReady] = useState(false);
 const [busy, setBusy] = useState(false);
 const [message, setMessage] = useState("");
 useEffect(() => { let active = true; loadMarketingPlan(listingId).then(p => { if(active) { setPlan(p); setReady(true); } }).catch(() => { if(active) setMessage("Marketing plan unavailable. You can continue without optional services."); }); return () => { active = false; }; }, [listingId]);
 const totals = estimatePlan(pack.upfront, pack.monthly, plan);
 const index = ["starter", "pro", "elite"].indexOf(pack.id);
 const included = COMPARE_GROUPS.find(g => g.title === "Marketing services")?.rows.filter(r => r.packs[index]) ?? [];
 async function save() { setBusy(true); setMessage(""); try { setPlan(await saveMarketingPlan(listingId, normalisePlan(plan))); setMessage("Marketing preferences saved. No services ordered or charged."); } catch { setMessage("Could not save marketing preferences. Please try again."); } finally { setBusy(false); } }
 return <section className="space-y-4 rounded-2xl bg-sunday-mint p-5">
 <h3 className="text-xl font-bold">Your marketing plan (optional)</h3>
 <p className="text-sm">Included in {pack.name}: {included.map(r => r.label).join(", ")}. Optional concierge services are separate from included tools; we will confirm scope to avoid duplicate charges.</p>
 <fieldset disabled={!ready || busy} className="space-y-3"><legend className="font-bold">Request a quote for extra help</legend>
 {services.map(s => <label key={s.id} className="flex gap-2 rounded-xl bg-white p-3"><input type="checkbox" checked={plan.services.includes(s.id)} onChange={e => { setMessage("Unsaved preferences"); setPlan(p => ({...p, services: e.target.checked ? [...p.services,s.id] : p.services.filter(x => x !== s.id)})); }} />{s.name} (quote required)</label>)}
 <label className="block font-semibold">External advertising budget (NZD, optional)<input className="block w-full rounded-xl border bg-white p-3" type="number" min={0} max={100000} step={1} value={plan.budget} onChange={e => { setMessage("Unsaved preferences"); setPlan(p => ({...p,budget:Number(e.target.value)})); }} /></label>
 <button type="button" onClick={save} className="rounded-full bg-sunday-purple px-5 py-2 font-bold text-white">Save marketing preferences</button></fieldset>
 <p role="status" className="text-sm">{message}</p>
 <div className="space-y-3 rounded-xl bg-white p-4 text-sm">
  <div>
    <p className="font-bold">Charged by VendorHub today</p>
    <p>{pack.name} pack: {nzd(pack.upfront)} one-off fee + {nzd(pack.monthly)} first month = <strong>{nzd(totals.firstPayment)} incl. GST</strong></p>
    <p>Then {nzd(pack.monthly)} a month while your listing is live. It stops when your home sells or you withdraw your listing.</p>
  </div>
  <div>
    <p className="font-bold">Not charged today</p>
    <p>External advertising budget: {nzd(plan.budget)} (paid separately to the advertiser, not VendorHub)</p>
    <p>Optional services: {totals.quoteRequired ? "a quote is needed before you pay anything" : "none selected"}</p>
  </div>
</div>
 <p className="text-xs">Planning subtotal excludes quotes, third-party fees and later monthly payments. Only the package is included in the existing checkout. Saving preferences does not order services, launch ads or authorise spending. You may skip this section.</p>
 </section>;
}

