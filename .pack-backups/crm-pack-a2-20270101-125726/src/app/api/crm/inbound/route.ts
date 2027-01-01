import { supabaseAdmin } from "@/lib/supabase/admin";
import { authorised, parseInbound } from "@/lib/crm/inbound";
export const runtime="nodejs";
export async function POST(req: Request) {
 if (!authorised(req.headers.get("authorization"),process.env.VH_INBOUND_SECRET)) return new Response(null,{status:401});
 const reader=req.body?.getReader(); if(!reader) return new Response(null,{status:400});
 const chunks: Uint8Array[]=[]; let size=0;
 try { while(true){ const {done,value}=await reader.read(); if(done)break; size+=value.byteLength; if(size>100000){await reader.cancel();return new Response(null,{status:413});} chunks.push(value); } } catch {return new Response(null,{status:400});}
 let input:unknown; try { input=JSON.parse(Buffer.concat(chunks).toString("utf8")); } catch {return new Response(null,{status:400});}
 const x=parseInbound(input); if(!x)return new Response(null,{status:400});
 const {error}=await supabaseAdmin.rpc("vh_ingest_external",{p_recipient:x.recipient,p_sender:x.sender,p_event:x.eventId,p_subject:x.subject,p_body:x.body});
 return new Response(null,{status:error?503:204});
}
