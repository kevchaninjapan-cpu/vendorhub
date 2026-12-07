import { ImageResponse } from "next/og";
import { getListingBySlug } from "@/lib/marketplace/queries";
import { priceLabel, summaryLine } from "@/lib/marketplace/format";

export const alt = "VendorHub listing";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Sunday colours (written out here because this image is drawn outside the website's CSS)
const INK = "#1B1A33";
const MUTED = "#615E80";
const PURPLE = "#5B4BDB";
const LAVENDER = "#F7F5FF";
const PEACH = "#FF8A5B";

// In Next.js 16, "params" arrives as a promise, so it has to be awaited.
export default async function OG({
  params,
}: {
  params: Promise<{ region: string; suburb: string; slug: string }>;
}) {
  const { slug } = await params;
  const listing = await getListingBySlug(slug);
  const where = [listing?.suburb, listing?.region].filter(Boolean).join(" \u00b7 ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 60,
          backgroundColor: LAVENDER,
          color: INK,
          fontFamily: "system-ui, sans-serif",
        }}
      >
        {/* Logo: "Vendor" + purple "Hub" pill */}
        <div style={{ display: "flex", alignItems: "center", fontSize: 34, fontWeight: 700 }}>
          <div style={{ display: "flex" }}>Vendor</div>
          <div
            style={{
              display: "flex",
              marginLeft: 6,
              padding: "2px 14px",
              borderRadius: 12,
              backgroundColor: PURPLE,
              color: "#fff",
            }}
          >
            Hub
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 58, fontWeight: 700, lineHeight: 1.1 }}>
            {listing?.headline ?? listing?.formatted_address ?? "Property listing"}
          </div>
          <div style={{ marginTop: 18, fontSize: 40, fontWeight: 700, color: PURPLE }}>
            {listing
              ? priceLabel({
                  method: listing.method_of_sale,
                  askingPrice: listing.asking_price,
                  priceText: listing.price_text,
                  beoAmount: listing.beo_amount,
                  tenderCloseAt: listing.tender_close_at,
                })
              : "View on VendorHub"}
          </div>
          <div style={{ marginTop: 12, fontSize: 28, color: MUTED }}>
            {listing ? summaryLine(listing.bedrooms, listing.bathrooms, listing.parking) : ""}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", fontSize: 24, color: MUTED }}>
          <div
            style={{
              display: "flex",
              width: 14,
              height: 14,
              borderRadius: 7,
              backgroundColor: PEACH,
              marginRight: 12,
            }}
          />
          <div style={{ display: "flex" }}>{where || "New Zealand"}</div>
        </div>
      </div>
    ),
    { ...size }
  );
}
