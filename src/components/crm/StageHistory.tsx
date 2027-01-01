import { getStageEvents } from "@/lib/crm/pipeline-server";
import { describeStageEvent } from "@/lib/crm/pipeline";
import { formatNzDate, formatNzTime } from "@/lib/viewings/time";

// Stage changes the seller made for one contact, and any reason they gave for a lost buyer.
// Automatic stage changes are not recorded, because the stage is worked out each time from what happened.
export default async function StageHistory({ listing, kind, id }: { listing: string; kind: string; id: string }) {
  const { events, failed } = await getStageEvents(listing, kind, id);
  if (events.length === 0 && !failed) return null;

  return (
    <section aria-labelledby="stage-history-heading" className="space-y-3 rounded-2xl bg-surface p-5">
      <h2 id="stage-history-heading" className="text-xl font-bold">
        Stage history
      </h2>
      {failed ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">
          The stage history could not be loaded. If you have not yet applied the CRM D database script, do that first.
        </p>
      ) : (
        <p className="text-sm text-slate-600">Changes you made to this contact&apos;s stage. Automatic stage changes are not listed.</p>
      )}
      <ol className="space-y-2">
        {events.slice(0, 10).map((e, i) => (
          <li key={`${e.created_at}:${i}`} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white p-3 text-sm ring-1 ring-inset ring-slate-200">
            <span className="font-semibold">{describeStageEvent(e, kind)}</span>
            <span className="text-xs text-slate-600">
              {formatNzDate(e.created_at)}, {formatNzTime(e.created_at)}
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
