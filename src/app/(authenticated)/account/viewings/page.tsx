import Link from "next/link";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Metadata } from "next";
import PageHeader from "@/components/account/PageHeader";
import { card, pillOutline, pillPrimary, pillSm } from "@/components/account/styles";
import CancelViewingButton from "@/components/viewings/CancelViewingButton";
import { getMyViewings, type MyViewing } from "@/lib/viewings/mine";
import { googleCalendarUrl, icsDataUri } from "@/lib/viewings/calendar";
import { formatNzDate, formatNzTime } from "@/lib/viewings/time";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "My viewings \u2014 VendorHub", robots: { index: false, follow: false } };

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://vendorhub.co.nz").replace(/\/$/, "");

function Pill({ kind }: { kind: MyViewing["kind"] }) {
  return (
    <span
      className={
        "rounded-full px-2.5 py-1 text-xs font-bold " +
        (kind === "private" ? "bg-sunday-peach-soft text-slate-800" : "bg-blue-50 text-sunday-purple")
      }
    >
      {kind === "private" ? "Private viewing" : "Open home"}
    </span>
  );
}

function When({ v }: { v: MyViewing }) {
  return (
    <>
      <p className="text-lg font-bold text-slate-900">{formatNzDate(v.start)}</p>
      <p className="text-sm font-semibold text-slate-700">
        {formatNzTime(v.start)} &ndash; {formatNzTime(v.end)} <span className="font-normal text-slate-500">(New Zealand time)</span>
      </p>
    </>
  );
}

export default async function MyViewingsPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin?redirect=%2Faccount%2Fviewings");

  const { upcoming, past } = await getMyViewings(user.id);
  const base = siteUrl();

  return (
    <div className="max-w-3xl">
      <PageHeader
        eyebrow="Buying"
        title="My viewings"
        description="Open homes and private viewings you've booked."
        actions={
          <Link href="/buy" className={pillPrimary}>
            Browse homes
          </Link>
        }
      />

      {upcoming.length === 0 ? (
        <div className="rounded-[28px] bg-sunday-peach-soft p-10 text-center">
          <h2 className="text-xl">No viewings booked</h2>
          <p className="mt-2 text-slate-600">
            Open a home you like, then choose an open home time or request a private viewing.
          </p>
          <Link href="/buy" className={pillOutline + " mt-6"}>
            Browse homes
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {upcoming.map((v) => {
            const url = v.path ? base + v.path : base;
            const event = {
              id: v.id,
              title: v.title,
              location: v.hidden ? "" : v.location,
              start: v.start,
              end: v.end,
              url,
            };
            return (
              <li key={v.id} className={card}>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <When v={v} />
                    <p className="mt-3 font-bold text-slate-900">
                      {v.path ? (
                        <Link href={v.path} className="transition-colors hover:text-sunday-purple">
                          {v.title}
                        </Link>
                      ) : (
                        v.title
                      )}
                    </p>
                    <p className="text-sm text-slate-600">{v.location}</p>
                  </div>
                  <Pill kind={v.kind} />
                </div>

                {v.hidden ? (
                  <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
                    The owner shares the street address with you directly. Check your{" "}
                    <Link href="/account/messages" className="font-bold text-sunday-purple underline underline-offset-2">
                      messages
                    </Link>{" "}
                    before you go.
                  </p>
                ) : null}
                {v.notes ? <p className="mt-3 text-sm text-slate-600">Note from the owner: {v.notes}</p> : null}

                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200/70 pt-4">
                  <a href={icsDataUri(event)} download="viewing.ics" className={pillSm.outline}>
                    Add to calendar
                  </a>
                  <a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" className={pillSm.outline}>
                    Google Calendar
                  </a>
                  {v.path ? (
                    <Link href={v.path} className={pillSm.outline}>
                      View listing
                    </Link>
                  ) : null}
                  <Link href="/account/messages" className={pillSm.outline}>
                    Messages
                  </Link>
                  <CancelViewingButton viewingId={v.id} />
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {past.length > 0 ? (
        <details className="group mt-8 rounded-2xl bg-surface px-5 py-4 shadow-sm">
          <summary className="cursor-pointer list-none text-sm font-bold text-slate-700 hover:text-sunday-purple">
            <span className="inline-block transition-transform group-open:rotate-90">{"\u25B8"}</span> Past viewings ({past.length})
          </summary>
          <ul className="mt-4 space-y-3">
            {past.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <span className="font-semibold text-slate-800">
                  {formatNzDate(v.start)}, {formatNzTime(v.start)}
                </span>
                <span className="text-slate-600">{v.title}</span>
                {v.path ? (
                  <Link href={v.path} className="font-bold text-sunday-purple hover:underline">
                    View listing
                  </Link>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}
