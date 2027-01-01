import { getDuplicateGroups } from "@/lib/crm/activity-server";
import { reasonText, type MatchRow } from "@/lib/crm/activity";
import { setContactLink } from "@/lib/crm/activity-actions";

const KIND_LABELS = { native: "Registered buyer", external: "External enquiry", manual: "Contact you added" } as const;

function Person({ p }: { p: MatchRow }) {
  return (
    <div className="min-w-0">
      <p className="break-all font-semibold">{p.c_name}</p>
      <p className="text-xs text-slate-600">{KIND_LABELS[p.c_kind]}</p>
    </div>
  );
}

// Possible duplicate contacts on the buyer contacts page. It only suggests. Nothing is merged,
// and linking two contacts only brings their activity together on the profile.
export default async function DuplicateSuggestions() {
  const { groups, failed } = await getDuplicateGroups();
  if (groups.length === 0 && !failed) return null;

  return (
    <section aria-labelledby="duplicates-heading" className="space-y-3 rounded-2xl bg-sunday-butter p-5">
      <h2 id="duplicates-heading" className="text-xl font-bold">
        Possible duplicate contacts
      </h2>
      <p className="text-sm text-slate-700">
        These contacts on the same property share an email address or phone number. Tell us whether they are the same person. Nothing is merged, and a registered
        buyer&apos;s private account email is never used.
      </p>
      {failed ? (
        <p role="alert" className="text-sm">
          Some suggestions could not be loaded.
        </p>
      ) : null}
      {groups.map((g) => (
        <div key={g.listingId} className="space-y-2">
          <h3 className="text-sm font-bold">{g.title}</h3>
          {g.suggestions.map((s) => (
            <form key={`${s.a.c_kind}:${s.a.c_id}:${s.b.c_kind}:${s.b.c_id}`} action={setContactLink} className="space-y-2 rounded-xl bg-white p-3">
              <input type="hidden" name="listing" value={g.listingId} />
              <input type="hidden" name="a_kind" value={s.a.c_kind} />
              <input type="hidden" name="a_id" value={s.a.c_id} />
              <input type="hidden" name="b_kind" value={s.b.c_kind} />
              <input type="hidden" name="b_id" value={s.b.c_id} />
              <div className="grid gap-3 sm:grid-cols-2">
                <Person p={s.a} />
                <Person p={s.b} />
              </div>
              <p className="text-xs text-slate-700">{reasonText(s.reasons)}</p>
              <div className="flex flex-wrap gap-2">
                <button name="status" value="same" className="rounded-full bg-sunday-purple px-4 py-1.5 text-xs font-bold text-white">
                  Same person
                </button>
                <button name="status" value="different" className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-xs font-bold text-slate-700">
                  Different people
                </button>
              </div>
            </form>
          ))}
        </div>
      ))}
    </section>
  );
}
