"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { addContactTask } from "@/lib/crm/pipeline-actions";
import { MAX_TASK_TITLE, defaultTaskDue, nzToday, taskTargetFromRec } from "@/lib/crm/pipeline";

// "Add as task" on a recommendation about one buyer. Creates a private follow-up. Sends nothing.
export default function AddAsTaskButton({ recKey, listingId, title }: { recKey: string; listingId: string; title: string }) {
  const target = taskTargetFromRec(recKey);
  const [open, setOpen] = useState(false);
  const [due, setDue] = useState(() => defaultTaskDue());
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  if (!target) return null;

  function save() {
    if (!target) return;
    setError(null);
    start(async () => {
      const res = await addContactTask(listingId, target.kind, target.contactId, title.slice(0, MAX_TASK_TITLE), due);
      if (!res.ok) return setError(res.error);
      setDone(true);
      setOpen(false);
      toast.success("Follow-up added");
    });
  }

  if (done) return <span className="text-xs font-semibold text-emerald-800">Added to your follow-ups</span>;

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      {open ? (
        <>
          <label className="sr-only" htmlFor={`due-${recKey}`}>
            Due date
          </label>
          <input id={`due-${recKey}`} type="date" value={due} min={nzToday()} onChange={(e) => setDue(e.target.value)} className="rounded-lg border border-slate-300 bg-white p-1 text-xs" />
          <button type="button" disabled={pending} onClick={save} className="rounded-full bg-sunday-purple px-3 py-1 text-xs font-bold text-white disabled:opacity-60">
            {pending ? "Adding..." : "Add"}
          </button>
          <button type="button" disabled={pending} onClick={() => setOpen(false)} className="text-xs font-semibold text-slate-600 underline">
            Cancel
          </button>
        </>
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="rounded-full border border-slate-300 bg-white px-3 py-1 text-xs font-bold text-slate-700 hover:border-sunday-purple">
          Add as task
        </button>
      )}
      {error ? (
        <span role="alert" className="w-full text-xs font-semibold text-red-700">
          {error}
        </span>
      ) : null}
    </span>
  );
}
