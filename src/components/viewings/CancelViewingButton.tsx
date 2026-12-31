"use client";
// Cancel button for one booking on the My viewings page.

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { cancelViewing } from "@/lib/viewings/actions";
import { pillSm } from "@/components/account/styles";

export default function CancelViewingButton({ viewingId }: { viewingId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  function cancel() {
    if (!window.confirm("Cancel this booking? The seller will be told.")) return;
    start(async () => {
      const res = await cancelViewing(viewingId);
      if (!res.ok) {
        toast.error(res.error ?? "Couldn't cancel the booking.");
        return;
      }
      toast.success("Booking cancelled");
      router.refresh();
    });
  }

  return (
    <button type="button" onClick={cancel} disabled={pending} className={pillSm.danger}>
      {pending ? "Cancelling\u2026" : "Cancel booking"}
    </button>
  );
}
