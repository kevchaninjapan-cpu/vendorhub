"use server";
import { inboxDb } from "./external-inbox";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { repliesReady } from "./external-reply";
import { redirect } from "next/navigation";
export async function queueReply(id:string,form:FormData){
 const path=`/account/messages/external/${id}`;
 if(!/^[0-9a-f-]{36}$/i.test(id))redirect("/account/messages");
 if(!repliesReady(process.env))redirect(path+"?error=disabled");
 const db=await inboxDb();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/signin");
 const body=form.get("body"),parent=form.get("parent"),request=form.get("request");
 if(typeof body!=="string"||!body.trim()||body.length>12000||typeof parent!=="string"||!/^[0-9a-f-]{36}$/i.test(parent)||typeof request!=="string"||!/^[0-9a-f-]{36}$/i.test(request))redirect(path+"?error=invalid");
 const {error}=await supabaseAdmin.rpc("vh_queue_external_reply",{p_actor:user.id,p_contact:id,p_parent:parent,p_body:body,p_request:request});
 redirect(path+(error?"?error=queue":"?queued=1"));
}
