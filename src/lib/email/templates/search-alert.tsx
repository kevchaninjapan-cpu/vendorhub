// Daily alert email: new homes matching a buyer's saved search.
// Inline styles only (email apps ignore the site's CSS). Says why it was sent
// and has a working unsubscribe link (Unsolicited Electronic Messages Act 2007).
import type { AlertHome } from "@/lib/alerts/types";

type Props = {
  alertName: string;
  homes: AlertHome[];
  total: number;
  siteUrl: string;
  seeAllUrl: string;
  manageUrl: string;
  unsubscribeUrl: string;
};

const PURPLE = "#5B4BDB";
const INK = "#1B1A33";
const MUTED = "#615E80";

export default function SearchAlert({ alertName, homes, total, siteUrl, seeAllUrl, manageUrl, unsubscribeUrl }: Props) {
  const more = total - homes.length;
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 560, color: INK }}>
      <p style={{ fontSize: 13, color: MUTED, margin: 0 }}>{`Your alert: ${alertName}`}</p>
      <h1 style={{ fontSize: 22, margin: "6px 0 16px" }}>
        {total === 1 ? "1 new home matches your alert" : `${total} new homes match your alert`}
      </h1>

      {homes.map((h) => (
        <a
          key={h.id}
          href={siteUrl + h.path}
          style={{
            display: "block",
            textDecoration: "none",
            color: INK,
            border: "1px solid #E7E3F7",
            borderRadius: 14,
            overflow: "hidden",
            marginBottom: 12,
          }}
        >
          {h.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={h.photo} alt="" width={560} style={{ width: "100%", height: "auto", display: "block" }} />
          ) : null}
          <div style={{ padding: "12px 14px" }}>
            <div style={{ fontSize: 18, fontWeight: 700, color: PURPLE }}>{h.price}</div>
            <div style={{ fontSize: 15, fontWeight: 600, marginTop: 2 }}>{h.title}</div>
            <div style={{ fontSize: 13, color: MUTED, marginTop: 2 }}>
              {h.location}
              {h.facts ? ` \u00B7 ${h.facts}` : ""}
            </div>
          </div>
        </a>
      ))}

      <p style={{ margin: "20px 0" }}>
        <a
          href={seeAllUrl}
          style={{
            background: PURPLE,
            color: "white",
            padding: "12px 20px",
            textDecoration: "none",
            borderRadius: 999,
            display: "inline-block",
            fontWeight: 700,
          }}
        >
          {more > 0 ? `See all ${total} new homes` : "See these homes on VendorHub"}
        </a>
      </p>

      <hr style={{ border: "none", borderTop: "1px solid #E7E3F7", margin: "24px 0" }} />
      <p style={{ fontSize: 12, color: MUTED, lineHeight: 1.5 }}>
        {"You're receiving this because you set up a search alert on VendorHub. We email at most once a day, and only when a new home matches. Street addresses the owner has hidden are never shown."}
      </p>
      <p style={{ fontSize: 12 }}>
        <a href={manageUrl} style={{ color: MUTED }}>
          Manage your alerts
        </a>
        {" \u00B7 "}
        <a href={unsubscribeUrl} style={{ color: MUTED }}>
          Stop this alert
        </a>
      </p>
    </div>
  );
}
