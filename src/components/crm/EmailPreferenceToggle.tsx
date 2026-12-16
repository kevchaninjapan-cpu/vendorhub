"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { setMyEmailOptOut } from "@/lib/crm/email";

export default function EmailPreferenceToggle({
  listingId,
  initialOptedOut,
}: {
  listingId: string;
  initialOptedOut: boolean;
}) {
  const [optedOut, setOptedOut] = useState(initialOptedOut);
  const [pending, run] = useTransition();

  function change(next: boolean) {
    run(async () => {
      const res = await setMyEmailOptOut(listingId, next);
      if (!res.ok) {
        toast.error(res.error ?? "Couldn't save your setting.");
        return;
      }
      setOptedOut(next);
      toast.success(next ? "You won't get emails about this listing." : "Emails about this listing are back on.");
    });
  }

  return (
    <label className="mt-4 flex items-start gap-2 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
      <input
        type="checkbox"
        checked={optedOut}
        disabled={pending}
        onChange={(e) => change(e.target.checked)}
        className="mt-0.5"
      />
      <span>
        <span className="font-medium text-slate-900">{"Don't email me about this listing"}</span>
        <span className="block text-xs text-slate-500">
          {"The seller can send you follow-up emails about this home through VendorHub. Your email address is never shared with them."}
        </span>
      </span>
    </label>
  );
}