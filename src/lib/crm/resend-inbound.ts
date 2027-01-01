import { createHmac, timingSafeEqual } from "node:crypto";
export const receivingDomain = "leads.vendorhub.co.nz";
export function verifySignature(raw: string, headers: Headers, secret: string, now = Date.now()) {
  const id = headers.get("svix-id") || "", ts = headers.get("svix-timestamp") || "";
  if (!id || !/^\d{1,12}$/.test(ts) || Math.abs(now / 1000 - Number(ts)) > 300 || !/^whsec_[A-Za-z0-9+/]+={0,2}$/.test(secret)) return false;
  const key = Buffer.from(secret.slice(6), "base64"); if (key.length < 16) return false;
  const expected = createHmac("sha256", key).update(`${id}.${ts}.${raw}`).digest();
  return (headers.get("svix-signature") || "").split(/\s+/).some(s => {
    if (!s.startsWith("v1,")) return false;
    const actual = Buffer.from(s.slice(3), "base64");
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  });
}
export function record(x: unknown): Record<string, unknown> { return x && typeof x === "object" ? x as Record<string, unknown> : {}; }
export function addresses(x: unknown): string[] { return Array.isArray(x) ? x.filter((v): v is string => typeof v === "string").map(v=>v.trim().toLowerCase()) : []; }
export function recipient(x: unknown): string | null {
  const e=record(x); const all=[...new Set([...addresses(e.to),...addresses(e.cc),...addresses(e.bcc),...addresses(e.received_for)].filter(v=>v.endsWith("@"+receivingDomain)))];
  return all.length===1 && /^[a-z0-9-]+@leads\.vendorhub\.co\.nz$/.test(all[0]) ? all[0] : null;
}
export function prepareEmail(x: unknown): {message?: {recipient:string;sender:string;subject:string;body:string};reason?:string} {
 const e=record(x), headers=record(e.headers), auth=record(e.authentication);
 const header=(name:string)=>Object.entries(headers).find(([k])=>k.toLowerCase()===name)?.[1];
 if (auth.dmarc==="fail" || (typeof header("auto-submitted")==="string" && String(header("auto-submitted")).toLowerCase()!=="no") || /^(bulk|list|junk)$/i.test(String(header("precedence")||""))) return {reason:"filtered"} as const;
 if (typeof e.from!=="string" || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(e.from) || e.from.length>254 || e.from.toLowerCase().endsWith("@"+receivingDomain)) return {reason:"sender"} as const;
 const to=recipient(e); if(!to)return {reason:"recipient"} as const;
 const body=typeof e.text==="string"?e.text.trim():"";
 if(!body)return {reason:"no_plain_text"} as const;
 const subject=typeof e.subject==="string"?e.subject.slice(0,300):"";
 return {message:{recipient:to,sender:e.from.toLowerCase(),subject,body:body.slice(0,12000)}} as const;
}
export function inboundReady(env: Record<string,string|undefined>) { return env.VH_INBOUND_ENABLED==="true" && !!env.RESEND_INBOUND_API_KEY && !!env.RESEND_WEBHOOK_SECRET && env.VH_INBOUND_VERIFIED==="true"; }
export async function boundedText(response: Request|Response, limit: number) {
 const reader=response.body?.getReader(); if(!reader)throw new Error("EMPTY"); const chunks:Uint8Array[]=[]; let size=0;
 while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>limit){await reader.cancel();throw new Error("SIZE");}chunks.push(value);}
 return Buffer.concat(chunks).toString("utf8");
}
