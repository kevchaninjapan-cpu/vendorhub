// Follow-up email from a seller to a buyer, sent by VendorHub.
// Says who sent it and why, and has a working unsubscribe link
// (Unsolicited Electronic Messages Act 2007).

type Props = {
  listingTitle: string;
  body: string;
  replyUrl: string;
  listingUrl: string;
  unsubscribeUrl: string;
};

export default function CrmFollowUp({ listingTitle, body, replyUrl, listingUrl, unsubscribeUrl }: Props) {
  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 560, color: "#0f172a" }}>
      <p style={{ fontSize: 13, color: "#64748b" }}>{`A message from the seller of ${listingTitle}`}</p>
      <div style={{ whiteSpace: "pre-wrap", fontSize: 15, lineHeight: 1.5 }}>{body}</div>
      <p style={{ marginTop: 24 }}>
        <a
          href={replyUrl}
          style={{
            background: "#10b981",
            color: "white",
            padding: "10px 16px",
            textDecoration: "none",
            borderRadius: 6,
            display: "inline-block",
          }}
        >
          Reply on VendorHub
        </a>
      </p>
      <p>
        <a href={listingUrl} style={{ color: "#047857" }}>
          View the listing
        </a>
      </p>
      <hr style={{ border: "none", borderTop: "1px solid #e2e8f0", margin: "24px 0" }} />
      <p style={{ fontSize: 12, color: "#64748b", lineHeight: 1.5 }}>
        {
          "You're receiving this because you contacted the seller about this home on VendorHub. It was sent on the seller's behalf by VendorHub (support@vendorhub.co.nz). Your email address hasn't been shared with the seller."
        }
      </p>
      <p style={{ fontSize: 12 }}>
        <a href={unsubscribeUrl} style={{ color: "#64748b" }}>
          Stop emails about this listing
        </a>
      </p>
    </div>
  );
}