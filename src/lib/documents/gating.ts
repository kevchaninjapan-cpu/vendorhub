// src/lib/documents/gating.ts
// Which documents buyers cannot download until the seller approves them, only because the listing
// hides its street address. Documents the seller chose to control themselves are left out, because
// that was a deliberate choice and does not need a reminder.
import { effectiveKind, kindById, type PackDoc } from "./register";

export type GatingDoc = PackDoc & { reveals_address?: boolean | null; requires_seller_approval?: boolean | null };
export type GatedDoc = { id: string; label: string };

export function gatedByAddress(docs: GatingDoc[], addressMasked: boolean): GatedDoc[] {
  if (!addressMasked) return [];
  return docs
    .filter((d) => d.privacy_status === "seller_reviewed" && d.visibility !== "private" && !d.requires_seller_approval && d.reveals_address !== false)
    .map((d) => ({ id: d.id, label: kindById(effectiveKind(d))?.label ?? "Document" }))
    .sort((a, b) => a.label.localeCompare(b.label) || a.id.localeCompare(b.id));
}
