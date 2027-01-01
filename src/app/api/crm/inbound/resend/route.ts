import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { boundedText, verifySignature, record, recipient, prepareEmail } from "@/lib/crm/resend-inbound";
export const runtime="nodejs";
const reply=(status:number)=>new Response(null,{status});
export async function POST(req:Request) {
 if(process.env.VH_INBOUND_ENABLED!=="true")return reply(503);
 const key=process.env.RESEND_INBOUND_API_KEY, secret=process.env.RESEND_WEBHOOK_SECRET;
 if(!key||!secret)return reply(503);
 let raw:string; try{raw=await boundedText(req,100000);}catch{return reply(413);}
 if(!verifySignature(raw,req.headers,secret))return reply(401);
 let event:Record<string,unknown>;try{event=record(JSON.parse(raw));}catch{return reply(400);}
 if(event.type!=="email.received")return reply(200);
 const data=record(event.data), id=data.email_id;
 if(typeof id!=="string"||!/^[0-9a-f-]{36}$/i.test(id))return reply(400);
 const eventId=`resend:${id}`;
 const audit=async(status:string)=>{const {error}=await db.from("vh_inbound_receipts").upsert({event_id:eventId,status},{onConflict:"event_id",ignoreDuplicates:true});return reply(error?503:200);};
 try {
 const {data:seen,error:se}=await db.from("vh_inbound_receipts").select("event_id").eq("event_id",eventId).maybeSingle();if(se)return reply(503);if(seen)return reply(200);
 const to=recipient(data);if(!to)return audit("ambiguous_recipient");
 const {data:alias,error:ae}=await db.from("vh_property_aliases").select("address").eq("address",to).maybeSingle();if(ae)return reply(503);if(!alias)return audit("unknown_recipient");
 const res=await fetch(`https://api.resend.com/emails/receiving/${id}`,{headers:{Authorization:`Bearer ${key}`},cache:"no-store",signal:AbortSignal.timeout(10000)});
 if(!res.ok)return reply(503);
 let email:Record<string,unknown>;try{email=record(JSON.parse(await boundedText(res,2000000)));}catch{return reply(503);}
 if(email.id!==id||recipient(email)!==to)return audit("recipient_mismatch");
 const result=prepareEmail(email);if(!result.message)return audit(result.reason ?? "invalid");
 const m=result.message;
 const {data:status,error}=await db.rpc("vh_ingest_external_v2",{p_recipient:m.recipient,p_sender:m.sender,p_event:eventId,p_subject:m.subject,p_body:m.body,p_message_id:typeof email.message_id==="string"?email.message_id:null});
 if(error)return reply(503);
 return audit(String(status));
 }catch{return reply(503);}
}
