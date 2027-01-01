import { inboundReady } from "@/lib/crm/resend-inbound";
import AliasCopy from "@/components/crm/AliasCopy";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
export default async function Page({params}:{params:Promise<{id:string}>}) {
 const {id}=await params; const jar=await cookies();
 const db=createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,{cookies:{getAll:()=>jar.getAll(),setAll:()=>{}}});
 const {data:{user}}=await db.auth.getUser(); if(!user)redirect("/signin");
 const {data:l}=await db.from("listings").select("id,member_id,status,suburb").eq("id",id).eq("member_id",user.id).maybeSingle();if(!l)notFound();
 const {error}=await db.rpc("vh_ensure_aliases",{p_listing:id});
 const {data:aliases,error:ae}=await db.from("vh_property_aliases").select("address,source").eq("listing_id",id).order("source");
 const {data:messages,error:me}=await db.from("vh_external_enquiries").select("id,source,subject,body,created_at,vh_external_contacts(email)").eq("listing_id",id).order("created_at",{ascending:false}).limit(100);
 const ready=inboundReady(process.env) && ["live","under_offer"].includes(l.status) && !error && !ae && !me;
 return <main className="mx-auto max-w-4xl space-y-5 p-6"><Link href="/account/listings">Back to my listings</Link><h1 className="text-2xl font-bold">Property email and enquiries</h1><p>{ready ? "Property email is active." : "Property email service is not yet active for this listing. Do not advertise these addresses."}</p>{(error||ae||me)&&<p role="alert">External enquiry service is unavailable. Check database setup.</p>}{aliases?.map(a=><section key={a.address} className="rounded-xl border p-4"><strong>{a.source.replaceAll("_"," ")}</strong><AliasCopy address={a.address} ready={ready} /></section>)}<h2 className="text-xl font-bold">External enquiries</h2><p>Source identifies the advertised email channel, not verified buyer origin. Sender identity is unverified.</p>{messages?.map(m=><article key={m.id} className="rounded-xl border p-4"><p>{m.source} · {new Date(m.created_at).toLocaleString("en-NZ",{timeZone:"Pacific/Auckland"})}</p><p>{JSON.stringify(m.vh_external_contacts)}</p><strong>{m.subject}</strong><p className="whitespace-pre-wrap break-words">{m.body}</p></article>)}</main>;
}
