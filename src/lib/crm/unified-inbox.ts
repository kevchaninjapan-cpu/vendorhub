export type UnifiedItem={id:string; kind:"native"|"external"; listingId:string; title:string; name:string; source:string; sources:string[]; preview:string; at:string; unread:number; archived:boolean; role:string};
export const sourceLabels:Record<string,string>={vendorhub:"VendorHub",direct:"Direct email",trade_me:"Trade Me",facebook:"Facebook",instagram:"Instagram",google:"Google",print:"Print",open_home:"Open home",other:"Other"};
export function filterInbox(items:UnifiedItem[],f:{q?:string;property?:string;source?:string;view?:string}) {
 const q=(f.q||"").trim().toLowerCase();
 return items.filter(i=>(f.view==="archived"?i.archived:!i.archived)&& (f.view!=="unread"||i.unread>0) && (!f.property||i.listingId===f.property) && (!f.source||i.sources.includes(f.source)) && (!q||[i.name,i.title,i.preview].some(v=>v.toLowerCase().includes(q)))).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id));
}
