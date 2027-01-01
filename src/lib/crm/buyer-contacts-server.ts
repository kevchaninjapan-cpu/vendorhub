import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";
import type {BuyerContact} from "./buyer-contacts";
export async function contactDb(){const jar=await cookies();const db=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll(),setAll:()=>{}}});const {data:{user}}=await db.auth.getUser();if(!user)redirect("/signin");return {db,user};}
export async function getBuyerContacts(){const {db,user}=await contactDb();const [r,l]=await Promise.all([db.rpc("vh_my_buyer_contacts"),db.from("listings").select("id,headline,formatted_address,status").eq("member_id",user.id)]);return {rows:(r.data??[]) as BuyerContact[],listings:(l.data??[]) as {id:string;headline:string|null;formatted_address:string|null;status:string}[],failed:!!r.error||!!l.error};}
