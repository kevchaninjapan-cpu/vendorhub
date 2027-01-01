import { getContactActivity } from "@/lib/crm/activity-server";
import { EVENT_LABELS } from "@/lib/crm/activity";
import { formatNzDate, formatNzTime } from "@/lib/viewings/time";

// The activity timeline on a buyer's contact profile. Server component.
// It is a record of what happened between this buyer and this seller, nothing more.
export default async function ContactTimeline({ listing, kind, id }: { listing: string; kind: string; id: string }) {
  const a = await getContactActivity(listing, kind, id);
  const s = a.summary;
  const chips: [string, number][] = [
    ["Messages from buyer", s.messagesFromBuyer],
    ["Email enquiries", s.enquiries],
    ["Viewings attended", s.viewingsAttended],
    ["Viewings missed", s.viewingsMissed],
    ["Viewings booked or unrecorded", s.viewingsBooked],
    ["Offers", s.offers],
    ["Document access authorised", s.documentAccess],
  ];

  return (
    <section aria-labelledby="timeline-heading" className="space-y-4 rounded-2xl bg-surface p-5">
      <h2 id="timeline-heading" className="text-xl font-bold">
        Activity
      </h2>
      <p className="text-sm text-slate-600">
        Messages, viewings, offers and document access for this buyer on this property. &ldquo;Access authorised&rdquo; means the document was made available to
        them. It does not show that they opened or read it. This does not show which pages they looked at. Use it only to manage your sale.
      </p>

      {a.failed ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">
          Some activity could not be loaded. If you have not yet applied the CRM C2C database script, do that first.
        </p>
      ) : null}

      <ul className="flex flex-wrap gap-2 text-xs">
        {chips
          .filter(([, n]) => n > 0)
          .map(([label, n]) => (
            <li key={label} className="rounded-full bg-sunday-peach-soft px-3 py-1 font-semibold">
              {label}: {n}
            </li>
          ))}
      </ul>

      {a.linked.length > 0 ? (
        <p className="text-sm text-slate-700">
          You have confirmed this is the same person as: <strong>{a.linked.map((l) => l.name).join(", ")}</strong>. Their activity is included below.
        </p>
      ) : null}

      {a.events.length === 0 && !a.failed ? <p className="text-sm text-slate-600">Nothing recorded yet.</p> : null}

      <ol className="space-y-2">
        {a.events.map((e, i) => (
          <li key={`${e.event_kind}:${e.ref_id ?? i}:${e.happened_at}:${i}`} className="rounded-xl bg-white p-3 text-sm ring-1 ring-inset ring-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">{EVENT_LABELS[e.event_kind] ?? "Activity"}</span>
              <span className="text-xs text-slate-600">
                {formatNzDate(e.happened_at)}, {formatNzTime(e.happened_at)}
              </span>
            </div>
            <p className="mt-1 break-words text-slate-800">{e.detail}</p>
            {e.via ? <p className="text-xs text-slate-600">From linked contact: {e.via}</p> : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
