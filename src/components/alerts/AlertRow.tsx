"use client";
// One alert on the account Alerts page: pause or resume it, or delete it.

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { deleteAlert, setAlertPaused } from "@/lib/alerts/actions";
import { card, pillSm } from "@/components/account/styles";

export default function AlertRow({
  id,
  name,
  active,
  createdLabel,
  href,
}: {
  id: string;
  name: string;
  active: boolean;
  createdLabel: string;
  href: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function toggle() {
    start(async () => {
      const res = await setAlertPaused(id, active);
      if (!res.ok) {
        toast.error(res.error ?? "Something went wrong.");
        return;
      }
      toast.success(active ? "Alert paused" : "Alert switched on");
      router.refresh();
    });
  }

  function remove() {
    if (!window.confirm("Delete this alert? You can always set up a new one.")) return;
    start(async () => {
      const res = await deleteAlert(id);
      if (!res.ok) {
        toast.error(res.error ?? "Something went wrong.");
        return;
      }
      toast.success("Alert deleted");
      router.refresh();
    });
  }

  return (
    <li className={card}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span
            className={
              "rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset " +
              (active
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200/70"
                : "bg-slate-100 text-slate-600 ring-slate-200")
            }
          >
            {active ? "Emailing daily" : "Paused"}
          </span>
          <h2 className="mt-3 text-lg font-bold text-slate-900">{name}</h2>
          <p className="text-sm text-slate-500">Created {createdLabel}</p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200/70 pt-4">
        <Link href={href} className={pillSm.outline}>
          View matching homes
        </Link>
        <button type="button" onClick={toggle} disabled={pending} className={pillSm.outline}>
          {active ? "Pause" : "Switch on"}
        </button>
        <button type="button" onClick={remove} disabled={pending} className={pillSm.danger}>
          Delete
        </button>
      </div>
    </li>
  );
}
