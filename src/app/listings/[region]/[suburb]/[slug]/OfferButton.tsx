"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import OfferModal, { type OfferListing } from "./OfferModal";

// Same look as the primary Button, but as a link (a button inside a link is invalid HTML)
const pillLink =
  "flex h-12 w-full items-center justify-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl";

export default function OfferButton({
  listing,
  isVerified,
  isSignedIn,
  isOwnListing,
}: {
  listing: OfferListing;
  isVerified: boolean;
  isSignedIn: boolean;
  isOwnListing: boolean;
}) {
  const [open, setOpen] = useState(false);

  if (isOwnListing) {
    return (
      <div className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600 ring-1 ring-inset ring-slate-200">
        This is your listing. Manage offers from your dashboard.
      </div>
    );
  }

  if (!isSignedIn) {
    const listingPath = `/listings/${listing.region?.toLowerCase()}/${listing.suburb
      ?.toLowerCase()
      .replace(/\s+/g, "-")}/${listing.slug}`;
    return (
      <Link href={`/signin?next=${listingPath}`} className={pillLink}>
        Sign in to make an offer
      </Link>
    );
  }

  if (!isVerified) {
    return (
      <div className="space-y-3">
        <Link href="/account/verify" className={pillLink}>
          Verify identity to make an offer
        </Link>
        <p className="text-xs text-slate-600">
          Verification is free and usually approved within 1 business day.
        </p>
      </div>
    );
  }

  return (
    <>
      <Button fullWidth size="lg" onClick={() => setOpen(true)}>
        Make an offer
      </Button>
      {open && <OfferModal listing={listing} onClose={() => setOpen(false)} />}
    </>
  );
}
