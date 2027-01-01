import "server-only";
import { contactDb } from "./buyer-contacts-server";
import { normaliseAttribution, type AttrRaw } from "./attribution";

// Reads the seller's own contacts and how far each got. Everything goes through the signed-in seller's own
// session, and the database function only returns that seller's data.

export async function getAttribution(): Promise<{ raw: AttrRaw; failed: boolean }> {
  const { db } = await contactDb();
  const { data, error } = await db.rpc("vh_attribution_rows");
  if (error) {
    console.error("[attribution] failed:", error.message);
    return { raw: { listings: [], contacts: [], links: [] }, failed: true };
  }
  return { raw: normaliseAttribution(data), failed: false };
}
