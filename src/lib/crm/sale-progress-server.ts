import "server-only";
import { contactDb } from "./buyer-contacts-server";
import { UUID_PATTERN, normaliseSale, normaliseSales, type Sale, type SalesData } from "./sale-progress";

// Reads the seller's own accepted sales. Everything goes through the signed-in seller's own session,
// and the database functions only return sales on that seller's listings.

export async function getSales(): Promise<{ data: SalesData; failed: boolean }> {
  const { db } = await contactDb();
  const { data, error } = await db.rpc("vh_my_sales");
  if (error) {
    console.error("[sales] list failed:", error.message);
    return { data: { today: "", sales: [] }, failed: true };
  }
  return { data: normaliseSales(data), failed: false };
}

export async function getSale(offerId: string): Promise<{ sale: Sale | null; today: string; failed: boolean }> {
  if (!UUID_PATTERN.test(offerId)) return { sale: null, today: "", failed: false };
  const { db } = await contactDb();
  const { data, error } = await db.rpc("vh_sale_detail", { p_offer: offerId });
  if (error) {
    // A sale that is not yours, is not accepted, or has fallen through looks the same as one that does not exist.
    const notFound = /SALE_NOT_FOUND/.test(error.message);
    if (!notFound) console.error("[sales] detail failed:", error.message);
    return { sale: null, today: "", failed: !notFound };
  }
  const today = typeof (data as { today?: unknown } | null)?.today === "string" ? String((data as { today: string }).today) : "";
  return { sale: normaliseSale(data), today, failed: false };
}
