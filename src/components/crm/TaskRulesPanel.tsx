"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { setTaskRule } from "@/lib/crm/pipeline-actions";
import { RULES, type RuleKey, type RuleSettings } from "@/lib/crm/pipeline";

// The two switches for automatic follow-up tasks. The tasks are private to the seller. VendorHub never
// contacts a buyer because of them.
export default function TaskRulesPanel({ settings }: { settings: RuleSettings }) {
  const [state, setState] = useState<RuleSettings>(settings);
  const [pending, start] = useTransition();

  function toggle(key: RuleKey, enabled: boolean) {
    const before = state;
    setState({ ...state, [key]: enabled });
    start(async () => {
      const res = await setTaskRule(key, enabled);
      if (!res.ok) {
        toast.error(res.error);
        setState(before);
        return;
      }
      toast.success(enabled ? "Switched on" : "Switched off");
    });
  }

  return (
    <details className="rounded-2xl bg-surface p-4 shadow-sm">
      <summary className="cursor-pointer text-sm font-bold">Automatic follow-up tasks</summary>
      <p className="mt-2 text-sm text-slate-600">
        VendorHub can add private follow-up tasks for you, once a day. They appear in your follow-ups and in your morning reminder email. Nothing is ever sent to a buyer.
      </p>
      <ul className="mt-3 space-y-2">
        {RULES.map((r) => (
          <li key={r.key}>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" checked={state[r.key]} disabled={pending} onChange={(e) => toggle(r.key, e.target.checked)} className="mt-0.5 h-4 w-4 accent-sunday-purple" />
              <span>
                <span className="font-semibold">{r.label}</span>
                <span className="block text-xs text-slate-600">{r.help}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
    </details>
  );
}
