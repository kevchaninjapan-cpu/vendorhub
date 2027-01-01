"use client";
import { useState } from "react";
export default function AliasCopy({address,ready}:{address:string;ready:boolean}) {
 const [status,setStatus]=useState("");
 return <div><p className="break-all">{ready?address:"Reserved until activation"}</p><button type="button" disabled={!ready} className="rounded-lg border px-3 py-1 text-sm disabled:opacity-50" onClick={async()=>{try{await navigator.clipboard.writeText(address);setStatus("Copied");}catch{setStatus("Copy failed; select the address manually.");}}}>Copy email</button><span className="ml-2 text-sm" role="status">{status}</span></div>;
}
