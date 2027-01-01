import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { UnifiedItem } from "./unified-inbox";
export async function inboxDb(){const jar=await cookies();return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll(),setAll:()=>{}}});}
type Row={id:string;listing_id:string;other_name:string;listing_title:string;last_body:string;last_message_at:string;source:string;sources:string[];unread:number;archived:boolean};
export async function externalItems():Promise<{items:UnifiedItem[];failed:boolean}>{
 const db=await inboxDb();const {data,error}=await db.rpc("vh_my_external_threads");
 return {failed:!!error,items:((data??[]) as Row[]).map(r=>({id:r.id,kind:"external",listingId:r.listing_id,title:r.listing_title,name:r.other_name,source:r.source,sources:r.sources,preview:r.last_body,at:r.last_message_at,unread:Number(r.unread),archived:r.archived,role:"seller"}))};
}
