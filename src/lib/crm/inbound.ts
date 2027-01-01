import { timingSafeEqual } from "node:crypto";
export function authorised(value: string | null, secret: string | undefined) {
  if (!secret || secret.length < 32 || !value) return false;
  const a=Buffer.from(value), b=Buffer.from(`Bearer ${secret}`);
  return a.length===b.length && timingSafeEqual(a,b);
}
export function parseInbound(input: unknown) {
  if (!input || typeof input !== "object") return null;
  const x=input as Record<string,unknown>;
  const { recipient, sender, eventId, subject, body }=x;
  if (typeof recipient!=="string" || !/^[a-z0-9-]+@leads\.vendorhub\.co\.nz$/i.test(recipient) || typeof sender!=="string" || sender.length>254 || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(sender) || typeof eventId!=="string" || !eventId.trim() || eventId.length>200 || typeof subject!=="string" || subject.length>300 || typeof body!=="string" || !body.trim() || body.length>12000) return null;
  return { recipient:recipient.toLowerCase(),sender:sender.toLowerCase(),eventId,subject,body:body.trim() };
}
