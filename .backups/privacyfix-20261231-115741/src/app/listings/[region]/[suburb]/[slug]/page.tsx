import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import {
  getListingBySlug,
  getListingMedia,
  getOpenHomes,
  getSoldListingBySlug,
} from "@/lib/marketplace/queries";
import SoldListingView from "@/components/listings/SoldListingView";
import { nzd, area, priceLabel, summaryLine } from "@/lib/marketplace/format";
import PhotoGallery from "./PhotoGallery";
import EnquiryForm from "./EnquiryForm";
import SaveButton from "./SaveButton";
import ShareButtons from "@/components/listings/ShareButtons";
import EvaluationCard from "./EvaluationCard";
import OfferButton from "./OfferButton";
import ListingDocuments from "@/components/listings/documents/ListingDocuments";
import ListingViewings from "@/components/listings/viewings/ListingViewings";
import ListingViewingRequest from "@/components/listings/viewings/ListingViewingRequest";

export const revalidate = 300;

type RouteParams = { region: string; suburb: string; slug: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<RouteParams>;
}): Promise<Metadata> {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);
  if (!listing) {
    const sold = await getSoldListingBySlug(slug);
    if (sold) return { title: `Sold: ${sold.headline ?? sold.suburb ?? "Home"} - VendorHub`, robots: { index: false } };
    return { title: "Listing not found - VendorHub" };
  }
  const title = listing.headline ?? listing.formatted_address ?? "Listing";
  return {
    title: `${title} — VendorHub`,
    description: listing.description?.slice(0, 160) ?? undefined,
    openGraph: {
      title,
      description: listing.description?.slice(0, 160),
      type: "website",
    },
    alternates: {
      canonical: `/listings/${listing.region?.toLowerCase()}/${listing.suburb
        ?.toLowerCase()
        .replace(/\s+/g, "-")}/${listing.slug}`,
    },
  };
}

export default async function PublicListingPage({
  params,
}: {
  params: Promise<RouteParams>;
}) {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);
  if (!listing) {
    const sold = await getSoldListingBySlug(slug);
    if (sold) return <SoldListingView listing={sold} />;
    notFound();
  }

  const [media, openHomes] = await Promise.all([
    getListingMedia(listing.id),
    getOpenHomes(listing.id),
  ]);

  // Auth + verification check for OfferButton
  const cookieStore = await cookies();
  const supabaseAuth = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  );
  const {
    data: { user },
  } = await supabaseAuth.auth.getUser();
  const isSignedIn = !!user;
  const isOwnListing = user?.id === listing.member_id;
  // Only what the offer button needs. The rest of the listing stays on the server.
  const offerListing = {
    id: listing.id,
    region: listing.region,
    suburb: listing.suburb,
    slug: listing.slug,
    headline: listing.headline,
    formatted_address: listing.formatted_address,
    asking_price: listing.asking_price,
  };

  let isVerified = false;
  if (user) {
    const { data: v } = await supabaseAuth
      .from("verifications")
      .select("status")
      .eq("user_id", user.id)
      .eq("status", "approved")
      .maybeSingle();
    isVerified = !!v;
  }

  // Starter is the default pack, so only Pro and Elite get a label (matches the search cards)
  const showPack = !!listing.pack_tier && listing.pack_tier !== "starter";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: listing.headline ?? listing.formatted_address,
    description: listing.description ?? undefined,
    url: `${process.env.NEXT_PUBLIC_SITE_URL}/listings/${listing.region?.toLowerCase()}/${listing.suburb
      ?.toLowerCase()
      .replace(/\s+/g, "-")}/${listing.slug}`,
    image: media.find((m) => m.is_cover)?.public_url,
    offers: listing.asking_price
      ? {
          "@type": "Offer",
          price: listing.asking_price,
          priceCurrency: "NZD",
        }
      : undefined,
    address: listing.formatted_address
      ? {
          "@type": "PostalAddress",
          streetAddress: listing.street_address,
          addressLocality: listing.suburb,
          addressRegion: listing.region,
          postalCode: listing.postcode,
          addressCountry: "NZ",
        }
      : undefined,
    geo:
      listing.lng != null && listing.lat != null
        ? {
            "@type": "GeoCoordinates",
            latitude: listing.lat,
            longitude: listing.lng,
          }
        : undefined,
    numberOfBedrooms: listing.bedrooms ?? undefined,
    numberOfBathroomsTotal: listing.bathrooms ?? undefined,
    floorSize:
      listing.floor_area_sqm != null
        ? {
            "@type": "QuantitativeValue",
            unitCode: "MTK",
            value: listing.floor_area_sqm,
          }
        : undefined,
  };

  const crumb = "transition-colors hover:text-sunday-purple";

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <main className="mx-auto max-w-7xl px-6 py-8">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="text-sm font-semibold text-slate-500">
          <Link href="/buy" className={crumb}>
            Buy
          </Link>
          <span className="mx-2 text-slate-300">/</span>
          <Link href={`/buy/${listing.region?.toLowerCase()}`} className={crumb}>
            {listing.region}
          </Link>
          <span className="mx-2 text-slate-300">/</span>
          <Link
            href={`/buy/${listing.region?.toLowerCase()}/${listing.suburb
              ?.toLowerCase()
              .replace(/\s+/g, "-")}`}
            className={crumb}
          >
            {listing.suburb}
          </Link>
        </nav>

        <div className="mt-5">
          <PhotoGallery media={media} />
        </div>

        <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_360px]">
          {/* ================= MAIN ================= */}
          <div className="min-w-0 space-y-8">
            <header>
              <div className="flex flex-wrap items-center gap-2">
                {listing.ready_to_buy && (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                    Ready to buy
                  </span>
                )}
                {showPack && (
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold capitalize text-sunday-purple ring-1 ring-inset ring-blue-200/70">
                    {listing.pack_tier}
                  </span>
                )}
                <span className="text-xs font-semibold text-slate-500">
                  Ref {listing.short_id}
                </span>
              </div>

              <h1 className="mt-4 text-3xl sm:text-4xl">
                {listing.headline ?? listing.formatted_address}
              </h1>
              <p className="mt-2 text-slate-600">{listing.formatted_address}</p>

              <p className="mt-5 text-3xl font-extrabold tracking-tight text-sunday-purple">
                {priceLabel({
                  method: listing.method_of_sale,
                  askingPrice: listing.asking_price,
                  priceText: listing.price_text,
                  beoAmount: listing.beo_amount,
                  tenderCloseAt: listing.tender_close_at,
                })}
              </p>
              <p className="mt-2 font-semibold text-slate-700">
                {summaryLine(listing.bedrooms, listing.bathrooms, listing.parking)}
                {listing.floor_area_sqm ? ` · Floor ${area(listing.floor_area_sqm)}` : ""}
                {listing.land_area_sqm ? ` · Land ${area(listing.land_area_sqm)}` : ""}
              </p>
            </header>

            {/* Key facts */}
            <section aria-label="Key facts" className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Fact label="Type" value={listing.property_type ?? "—"} />
              <Fact label="Bedrooms" value={listing.bedrooms ?? "—"} />
              <Fact label="Bathrooms" value={listing.bathrooms ?? "—"} />
              <Fact label="Parking" value={listing.parking ?? "—"} />
              <Fact label="Floor area" value={area(listing.floor_area_sqm)} />
              <Fact label="Land area" value={area(listing.land_area_sqm)} />
              <Fact label="Year built" value={listing.year_built ?? "—"} />
              <Fact label="Method of sale" value={listing.method_of_sale ?? "—"} />
              <Fact label="Asking" value={nzd(listing.asking_price)} />
            </section>

            <section className="rounded-2xl bg-surface p-6 shadow-md sm:p-8">
              <h2 className="text-xl">About this property</h2>
              <p className="mt-3 whitespace-pre-wrap leading-relaxed text-slate-700">
                {listing.description ?? "No description provided."}
              </p>
            </section>

            {!!listing.chattels?.length && (
              <section className="rounded-2xl bg-surface p-6 shadow-md sm:p-8">
                <h2 className="text-xl">Chattels</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {listing.chattels.map((c) => (
                    <li
                      key={c}
                      className="rounded-full bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-700 ring-1 ring-inset ring-slate-200"
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <ListingViewings listingId={listing.id} />
            <ListingViewingRequest listingId={listing.id} />
            <ListingDocuments listingId={listing.id} />
            <EvaluationCard listing={listing} />
          </div>

          {/* ================= SIDE PANEL ================= */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl bg-surface p-6 shadow-md">
              <h3 className="text-lg font-bold">Make an offer</h3>
              <div className="mt-4">
                <OfferButton
                  listing={offerListing}
                  isSignedIn={isSignedIn}
                  isVerified={isVerified}
                  isOwnListing={isOwnListing}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-surface p-6 shadow-md">
              <h3 className="text-lg font-bold">Interested?</h3>
              <p className="mt-1 text-sm text-slate-600">
                Get in touch with the seller through VendorHub&apos;s secure messaging.
              </p>
              <EnquiryForm listingId={listing.id} />
            </div>

            <SaveButton listingId={listing.id} />
            <ShareButtons title={listing.headline ?? "Home for sale"} />
          </aside>
        </div>
      </main>
    </>
  );
}

function Fact({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="rounded-xl bg-surface px-4 py-3 shadow-sm">
      <div className="text-xs font-bold uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-0.5 font-bold text-slate-900">{value}</div>
    </div>
  );
}
