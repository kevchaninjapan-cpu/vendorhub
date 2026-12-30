"use client";
// src/components/listings/location/LocationSettings.tsx
// Address privacy and pin position for a listing that's already submitted or live.

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import PinPicker from "@/components/listings/wizard/PinPicker";
import { notice, pillPrimary } from "@/components/account/styles";
import { updateListingLocation } from "@/lib/listings/location-actions";

export default function LocationSettings({
  listingId,
  address,
  initialShowAddress,
  lat,
  lng,
}: {
  listingId: string;
  address: string | null;
  initialShowAddress: boolean;
  lat: number | null;
  lng: number | null;
}) {
  const router = useRouter();
  const [showAddress, setShowAddress] = useState(initialShowAddress);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(
    lat != null && lng != null ? { lat, lng } : null
  );
  const [moved, setMoved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const changed = moved || showAddress !== initialShowAddress;

  function save() {
    setError(null);
    setDone(null);
    start(async () => {
      const res = await updateListingLocation(listingId, {
        showAddress,
        lat: moved && pin ? pin.lat : null,
        lng: moved && pin ? pin.lng : null,
      });
      if ("error" in res) {
        setError(res.error);
        return;
      }
      setMoved(false);
      toast.success("Location settings saved");
      setDone(
        res.linkChanged
          ? "Saved. Your listing has a new link. Old links still open your listing."
          : "Saved. Buyers will see the change straight away."
      );
      router.refresh();
    });
  }

  return (
    <section className="space-y-6 rounded-2xl bg-surface p-6 shadow-md sm:p-8">
      {address ? (
        <p className="font-bold text-slate-900">
          <span aria-hidden="true" className="text-sunday-purple">
            {"\u2713"}{" "}
          </span>
          {address}
        </p>
      ) : null}

      <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-slate-50 p-4">
        <input
          type="checkbox"
          checked={showAddress}
          onChange={(e) => setShowAddress(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 accent-sunday-purple"
        />
        <span>
          <span className="block font-bold text-slate-900">Show my street address publicly</span>
          <span className="mt-1 block text-sm text-slate-600">
            {showAddress
              ? "Buyers see your full address and an exact pin."
              : "Buyers see only your suburb and a shaded area on the map. Your listing link uses the suburb, not the street."}
          </span>
        </span>
      </label>

      {pin ? (
        <div>
          <p className="font-bold text-slate-900">Check your pin</p>
          <p className="mt-1 text-sm text-slate-600">
            Drag the pin or tap the map to put it on your home. You can move it up to 300 m.
          </p>
          <div className="mt-3">
            <PinPicker
              lat={pin.lat}
              lng={pin.lng}
              onChange={(la, ln) => {
                setPin({ lat: la, lng: ln });
                setMoved(true);
              }}
            />
          </div>
        </div>
      ) : (
        <p className={notice.warning + " p-4"}>
          This listing doesn&apos;t have a map position yet. Contact us and we&apos;ll add it.
        </p>
      )}

      <div aria-live="polite">
        {error ? <p className={notice.warning + " p-4"}>{error}</p> : null}
        {done ? <p className={notice.success + " p-4"}>{done}</p> : null}
      </div>

      <div className="flex justify-end border-t border-slate-200/70 pt-5">
        <button type="button" onClick={save} disabled={!changed || pending} className={pillPrimary}>
          {pending ? "Saving\u2026" : "Save changes"}
        </button>
      </div>
    </section>
  );
}
