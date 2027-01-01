"use server";
import { inboxDb } from "./external-inbox";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
export async function updateExternalThread(id:string,form:FormData){
 const action=form.get("action"),message=form.get("message"),draft=form.get("draft");
 if(!/^[0-9a-f-]{36}$/i.test(id)||typeof action!=="string"||!["read","archive","restore","draft"].includes(action))throw new Error("Invalid action");
 const db=await inboxDb();const {data:{user}}=await db.auth.getUser();if(!user)redirect("/signin");
 const {error}=await db.rpc("vh_update_external_thread",{p_contact:id,p_action:action,p_message:typeof message==="string"&&message?message:null,p_draft:typeof draft==="string"?draft:null});
 if(error)redirect(`/account/messages/external/${id}?error=1`);
 revalidatePath("/account/messages");revalidatePath(`/account/messages/external/${id}`);redirect(`/account/messages/external/${id}?saved=1`);
}
