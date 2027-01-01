import "server-only";
import { contactDb } from "./buyer-contacts-server";
import { getInterestGroups } from "./interest-server";
import { isContactKind, UUID_RE } from "./activity";
import {
  normaliseEvents,
  normaliseExtras,
  normaliseRuleSettings,
  type Extras,
  type InterestEntry,
  type LostEntry,
  type RuleSettings,
  type StageEvent,
} from "./pipeline";

// Server-side reads for CRM D. Everything goes through the signed-in seller's own session, so the
// database checks that each listing and contact belongs to them. A part that cannot be read is left
// out and flagged. It never stops the pipeline itself from showing.

export type PipelineExtension = {
  interest: InterestEntry[];
  lost: LostEntry[];
  extras: Extras;
  settings: RuleSettings;
  failed: boolean;
};

const EMPTY_EXTRAS: Extras = { today: "", leads: [], due: [] };

export async function getPipelineExtension(): Promise<PipelineExtension> {
  const { db } = await contactDb();
  let failed = false;

  async function safe<T>(label: string, fn: () => PromiseLike<T>, fallback: T): Promise<T> {
    try {
      return await fn();
    } catch (e) {
      const digest = (e as { digest?: unknown } | null)?.digest;
      if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e; // a sign-in redirect is not a failure
      console.error(`[pipeline] ${label} failed:`, e);
      failed = true;
      return fallback;
    }
  }

  const [interest, lost, extras, settings] = await Promise.all([
    safe<InterestEntry[]>(
      "interest",
      async () => {
        const res = await getInterestGroups();
        if (res.failed) failed = true;
        return res.groups.flatMap((g) => g.rows.map((r): InterestEntry => ({ listing_id: g.listingId, contact_id: r.contactId, level: r.level, source: r.source })));
      },
      [],
    ),
    safe<LostEntry[]>(
      "lost reasons",
      async () => {
        const { data, error } = await db
          .from("vh_stage_events")
          .select("listing_id, kind, contact_id, reason, created_at")
          .eq("event", "lost_reason")
          .order("created_at", { ascending: false })
          .limit(500);
        if (error) throw new Error(error.message);
        return ((data ?? []) as { listing_id: string; kind: string; contact_id: string; reason: string | null }[])
          .filter((r) => typeof r.reason === "string")
          .map((r): LostEntry => ({ listing_id: r.listing_id, kind: r.kind, contact_id: r.contact_id, reason: r.reason as string }));
      },
      [],
    ),
    safe<Extras>(
      "email and added contacts",
      async () => {
        const { data, error } = await db.rpc("vh_pipeline_extras");
        if (error) throw new Error(error.message);
        return normaliseExtras(data);
      },
      EMPTY_EXTRAS,
    ),
    safe<RuleSettings>(
      "task switches",
      async () => {
        const { data, error } = await db.from("vh_task_rule_settings").select("viewing_followup, offer_response").maybeSingle();
        if (error) throw new Error(error.message);
        return normaliseRuleSettings(data);
      },
      normaliseRuleSettings(null),
    ),
  ]);

  return { interest, lost, extras, settings, failed };
}

export async function getStageEvents(listing: string, kind: string, id: string): Promise<{ events: StageEvent[]; failed: boolean }> {
  if (!UUID_RE.test(listing) || !UUID_RE.test(id) || !isContactKind(kind)) return { events: [], failed: true };
  const { db } = await contactDb();
  const { data, error } = await db
    .from("vh_stage_events")
    .select("event, stage, reason, created_at")
    .eq("listing_id", listing)
    .eq("kind", kind)
    .eq("contact_id", id)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) {
    console.error("[pipeline] stage history failed:", error.message);
    return { events: [], failed: true };
  }
  return { events: normaliseEvents(data), failed: false };
}
