"use server";
import {contactDb} from "./buyer-contacts-server";
import {validId} from "./buyer-contacts";
import {redirect} from "next/navigation";
import {revalidatePath} from "next/cache";
const base="/account/contacts";
const field=(f:FormData,k:string)=>{const v=f.get(k);return typeof v==="string"?v:"";};
export async function createManualContact(f:FormData){const listing=field(f,"listing"),request=field(f,"request");if(!validId(listing)||!validId(request))redirect(base+"?error=1");const {db}=await contactDb();const {error}=await db.rpc("vh_create_manual_contact",{p_listing:listing,p_name:field(f,"name"),p_email:field(f,"email"),p_phone:field(f,"phone"),p_source:field(f,"source"),p_request:request});if(error)redirect(base+"?error=1");revalidatePath(base);redirect(base+"?saved=1");}
export async function updateBuyerContact(listing:string,kind:string,id:string,f:FormData){if(!validId(listing)||!validId(id)||!["native","external","manual"].includes(kind))redirect(base+"?error=1");const path=`${base}/${listing}/${kind}/${id}`;const {db}=await contactDb();const {error}=await db.rpc("vh_update_buyer_contact",{p_listing:listing,p_kind:kind,p_contact:id,p_name:field(f,"name"),p_phone:field(f,"phone"),p_interest:field(f,"interest"),p_notes:field(f,"notes"),p_archived:f.get("archived")==="on"});if(error)redirect(path+"?error=1");revalidatePath(base);revalidatePath(path);revalidatePath("/account/pipeline");redirect(path+"?saved=1");}
