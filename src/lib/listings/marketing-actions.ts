"use server";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { normalisePlan } from "./marketing-plan";
async function ownerDraft(id: string) {
 const db = await createClient() as unknown as SupabaseClient;
 const { data: { user } } = await db.auth.getUser();
 if (!user) throw new Error("Sign in first.");
 const { data, error } = await db.from("listings").select("id,member_id,status").eq("id", id).eq("member_id", user.id).maybeSingle();
 if (error || !data || !["draft", "rejected"].includes(data.status)) throw new Error("Draft unavailable.");
 return { db, user };
}
export async function loadMarketingPlan(id: string) {
 const { db } = await ownerDraft(id);
 const { data, error } = await db.from("listing_marketing_plans").select("plan").eq("listing_id", id).maybeSingle();
 if (error) throw new Error("Could not load marketing plan.");
 return normalisePlan(data?.plan ?? null);
}
export async function saveMarketingPlan(id: string, value: unknown) {
 const plan = normalisePlan(value);
 const { db, user } = await ownerDraft(id);
 const { error } = await db.from("listing_marketing_plans").upsert({ listing_id: id, member_id: user.id, plan }, { onConflict: "listing_id" });
 if (error) throw new Error("Could not save marketing plan.");
 return plan;
}

