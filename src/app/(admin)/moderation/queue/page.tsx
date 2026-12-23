import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import Link from "next/link";
import type { Metadata } from "next";
import { approveListing, rejectListing } from "@/lib/moderation/actions";

type Row = {
  id: string;
  short_id: string;
  status: string;
  pack_tier: string;
  formatted_address: string | null;
  headline: string | null;
  description: string | null;
  asking_price: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  floor_area_sqm: number | null;
  land_area_sqm: number | null;
  ready_to_buy: boolean;
  disclosures: Record<string, unknown> | null;
  member_id: string;
  created_at: string;
  updated_at: string;
};

type Media = {
  id: string;
  listing_id: string;
  public_url: string | null;
  is_cover: boolean;
};

export const metadata: Metadata = { title: "Moderation queue \u2014 VendorHub" };
export const dynamic = "force-dynamic";

const DASH = "\u2014";
const inputCls =
  "h-9 rounded-full border border-slate-200 bg-white px-4 text-xs text-slate-900 outline-none transition focus:border-sunday-purple focus:ring-4 focus:ring-sunday-purple/15";

async function getQueue() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    }
  );

  const { data: rows } = await supabase
    .from("listings")
    .select(
      "id, short_id, status, pack_tier, formatted_address, headline, " +
        "description, asking_price, bedrooms, bathrooms, parking, " +
        "floor_area_sqm, land_area_sqm, ready_to_buy, disclosures, " +
        "member_id, created_at, updated_at"
    )
    .eq("status", "pending_review")
    .order("created_at", { ascending: true })
    .returns<Row[]>();

  const safeRows: Row[] = rows ?? [];
  const ids = safeRows.map((r) => r.id);

  const { data: media } = ids.length
    ? await supabase
        .from("listing_media")
        .select("id, listing_id, public_url, is_cover")
        .in("listing_id", ids)
        .returns<Media[]>()
    : { data: [] as Media[] };

  const mediaByListing = new Map<string, Media[]>();
  (media ?? []).forEach((m) => {
    const list = mediaByListing.get(m.listing_id) ?? [];
    list.push(m);
    mediaByListing.set(m.listing_id, list);
  });

  return { rows: safeRows, mediaByListing };
}

export default async function ModerationQueuePage() {
  const { rows, mediaByListing } = await getQueue();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <header className="mb-8">
        <p className="text-xs font-bold uppercase tracking-widest text-sunday-purple">Moderation</p>
        <h1 className="mt-2 text-3xl text-slate-900">Moderation queue</h1>
        <p className="mt-1 text-sm text-slate-600">
          {rows.length === 0
            ? `Nothing waiting for review ${DASH} nice work.`
            : `${rows.length} listing${rows.length === 1 ? "" : "s"} awaiting review`}
        </p>
      </header>

      <div className="space-y-6">
        {rows.map((r) => {
          const media = mediaByListing.get(r.id) ?? [];
          const cover = media.find((m) => m.is_cover) ?? media[0];

          return (
            <article key={r.id} className="overflow-hidden rounded-[28px] bg-white shadow-md">
              <div className="grid gap-0 md:grid-cols-[260px_1fr]">
                <div className="aspect-square w-full overflow-hidden bg-slate-100">
                  {cover?.public_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover.public_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-sm text-slate-500">
                      No cover photo
                    </div>
                  )}
                </div>

                <div className="space-y-4 p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-lg text-slate-900">{r.headline ?? r.formatted_address ?? "(untitled)"}</h2>
                      <p className="text-sm text-slate-600">{r.formatted_address}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold capitalize text-sunday-purple">
                        {r.pack_tier}
                      </span>
                      {r.ready_to_buy && (
                        <span className="rounded-full bg-sunday-mint px-3 py-1 text-xs font-bold text-emerald-800">
                          Ready to buy
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
                    <Fact label="Beds" value={r.bedrooms ?? DASH} />
                    <Fact label="Baths" value={r.bathrooms ?? DASH} />
                    <Fact label="Parking" value={r.parking ?? DASH} />
                    <Fact label={"Floor m\u00B2"} value={r.floor_area_sqm ?? DASH} />
                    <Fact label={"Land m\u00B2"} value={r.land_area_sqm ?? DASH} />
                    <Fact
                      label="Asking"
                      value={r.asking_price ? `NZ$ ${r.asking_price.toLocaleString("en-NZ")}` : DASH}
                    />
                    <Fact label="Photos" value={media.length} />
                    <Fact
                      label="Submitted"
                      value={new Date(r.updated_at).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland" })}
                    />
                  </div>

                  {r.description && (
                    <details className="text-sm">
                      <summary className="cursor-pointer font-bold text-sunday-purple">Description</summary>
                      <p className="mt-2 whitespace-pre-wrap text-slate-700">{r.description}</p>
                    </details>
                  )}

                  <DisclosuresSummary disclosures={r.disclosures} />

                  {media.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto pt-1">
                      {media.map((m) =>
                        m.public_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={m.id}
                            src={m.public_url}
                            alt=""
                            className="h-16 w-16 flex-none rounded-xl object-cover"
                          />
                        ) : null
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                    <ApproveForm id={r.id} />
                    <RejectForm id={r.id} />
                    <Link
                      href={`/listings/preview/${r.id}`}
                      className="ml-auto text-xs font-bold text-sunday-purple hover:underline"
                    >
                      Open full preview {"\u2197"}
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-slate-50 px-3 py-2">
      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="font-semibold text-slate-900">{value}</div>
    </div>
  );
}

function DisclosuresSummary({ disclosures }: { disclosures: Record<string, unknown> | null }) {
  const d = disclosures ?? {};
  const items: ReadonlyArray<[string, unknown]> = [
    ["LIM", d["lim_provided"]],
    ["Title", d["title_provided"]],
    ["Weathertightness disclosed", d["weathertightness_disclosed"]],
    ["Unconsented works", d["unconsented_works"]],
    ["Building report", d["building_report_provided"]],
  ];
  return (
    <ul className="grid grid-cols-2 gap-1.5 text-xs md:grid-cols-3">
      {items.map(([label, val]) => (
        <li key={label} className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className={
              "flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold " +
              (val ? "bg-sunday-mint text-emerald-700" : "bg-slate-100 text-slate-400")
            }
          >
            {val ? "\u2713" : "\u2022"}
          </span>
          <span className="text-slate-700">
            {label}
            <span className="sr-only">{val ? ": yes" : ": no"}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

// ---------- Inline server-action forms -----------------------------------

function ApproveForm({ id }: { id: string }) {
  async function action(formData: FormData) {
    "use server";
    const notes = (formData.get("notes") as string) || undefined;
    await approveListing(id, notes);
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input name="notes" placeholder="Notes (optional)" aria-label="Approval notes" className={inputCls} />
      <button
        type="submit"
        className="inline-flex h-9 items-center rounded-full bg-sunday-purple px-4 text-xs font-bold text-white shadow-md transition hover:bg-blue-700"
      >
        Approve &amp; publish
      </button>
    </form>
  );
}

function RejectForm({ id }: { id: string }) {
  async function action(formData: FormData) {
    "use server";
    const reason = (formData.get("reason") as string) || "";
    await rejectListing(id, reason);
  }
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input name="reason" placeholder="Reason (required)" aria-label="Rejection reason" className={inputCls} />
      <button
        type="submit"
        className="inline-flex h-9 items-center rounded-full border border-rose-200 bg-white px-4 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
      >
        Reject
      </button>
    </form>
  );
}
