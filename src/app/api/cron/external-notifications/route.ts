import { supabaseAdmin as db } from "@/lib/supabase/admin";
import { authorised } from "@/lib/crm/inbound";
export const runtime="nodejs";
export async function GET(req:Request){
 if(!authorised(req.headers.get("authorization"),process.env.CRON_SECRET))return new Response(null,{status:401});
 if(process.env.VH_INBOUND_ENABLED!=="true"||process.env.VH_INBOUND_VERIFIED!=="true"||!process.env.RESEND_API_KEY||!process.env.EMAIL_FROM)return new Response(null,{status:503});
 const {data,error}=await db.rpc("vh_claim_external_notifications");if(error)return new Response(null,{status:503});
 let sent=0;
 for(const row of (data??[]) as {enquiry_id:string;listing_id:string;seller_id:string}[]){try{
 const {data:l}=await db.from("listings").select("member_id").eq("id",row.listing_id).maybeSingle();if(l?.member_id!==row.seller_id)continue;
 const {data:u}=await db.auth.admin.getUserById(row.seller_id);if(!u?.user?.email||!u.user.email_confirmed_at)continue;
 const url=`${(process.env.NEXT_PUBLIC_SITE_URL||"https://vendorhub.co.nz").replace(/\/$/,"")}/account/listings/${row.listing_id}/external-enquiries`;
 const res=await fetch("https://api.resend.com/emails",{method:"POST",headers:{Authorization:`Bearer ${process.env.RESEND_API_KEY}`,"Content-Type":"application/json","Idempotency-Key":`vh-external-${row.enquiry_id}`},body:JSON.stringify({from:process.env.EMAIL_FROM,to:[u.user.email],subject:"New VendorHub property enquiry",text:`You have a new external enquiry. Sign in to VendorHub to view it: ${url}`}),signal:AbortSignal.timeout(8000)});
 if(res.ok){const {error:e}=await db.from("vh_external_notification_queue").update({sent_at:new Date().toISOString()}).eq("enquiry_id",row.enquiry_id);if(!e)sent++;}
 }catch{/* queue remains retryable */}}
 return Response.json({sent});
}
