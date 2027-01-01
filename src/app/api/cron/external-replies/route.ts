import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { authorised } from "@/lib/crm/inbound";
import { repliesReady,replyPayload,classifyFailure,type ReplyRow } from "@/lib/crm/external-reply";
export const runtime="nodejs";
export async function GET(req:Request){
 if(!authorised(req.headers.get("authorization"),process.env.CRON_SECRET))return new Response(null,{status:401});
 if(!repliesReady(process.env))return new Response(null,{status:503});
 const {data,error}=await db.rpc("vh_claim_external_replies");if(error)return new Response(null,{status:503});
 let accepted=0;
 for(const row of (data??[]) as ReplyRow[]){try{
 const {data:l,error:le}=await db.from("listings").select("member_id,status").eq("id",row.listing_id).maybeSingle();if(le)continue;
 if(!l||l.member_id!==row.seller_id||!["live","under_offer"].includes(l.status)){await db.from("vh_external_replies").update({status:"needs_review",failure_code:"listing_inactive"}).eq("id",row.id).eq("status","processing");continue;}
 const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json","Idempotency-Key":`vh-reply-${row.id}`},body:JSON.stringify(replyPayload(row,process.env.EMAIL_FROM!)),signal:AbortSignal.timeout(8000)});
 if(!res.ok){await db.from("vh_external_replies").update({status:classifyFailure(res.status),failure_code:`http_${res.status}`}).eq("id",row.id).eq("status","processing");continue;}
 const receipt=await res.json();if(typeof receipt.id!=="string")continue;
 const {error:e}=await db.from("vh_external_replies").update({status:"sent",provider_id:receipt.id,sent_at:new Date().toISOString(),failure_code:null}).eq("id",row.id).eq("status","processing");if(!e)accepted++;
 }catch{/* uncertain outcome: retry with same idempotency key within bounded window */}}
 return Response.json({accepted});
}
