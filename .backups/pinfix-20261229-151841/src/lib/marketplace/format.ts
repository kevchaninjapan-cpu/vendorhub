export function nzd(value: number | null | undefined): string {
  if (value == null) return "—";
  return new Intl.NumberFormat("en-NZ", {
    style: "currency",
    currency: "NZD",
    maximumFractionDigits: 0,
  }).format(value);
}

export function area(value: number | null | undefined, unit = "m²"): string {
  if (value == null) return "—";
  return `${Math.round(value).toLocaleString("en-NZ")} ${unit}`;
}

/**
 * Tidies the free-text price a seller types (used for "price by negotiation").
 * Sellers often type just a number, so the "$" goes missing:
 *   "1200000" or "1,200,000"   -> "$1,200,000"
 *   "1.2m" / "950k"            -> "$1.2M" / "$950K"
 *   "Offers over 1,200,000"    -> "Offers over $1,200,000"
 * Anything that already has a "$", or has no amount in it, is left as typed.
 */
export function cleanPriceText(text: string | null | undefined): string | null {
  if (text == null) return null;
  const t = text.trim();
  if (!t) return null;

  // Just a number, with or without "$" and commas
  const plain = t.match(/^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?$/);
  if (plain) {
    const n = Number(t.replace(/[$,\s]/g, ""));
    if (Number.isFinite(n) && n > 0) return nzd(n);
  }

  // Short form like 1.2m or 950k
  const short = t.match(/^\$?\s*(\d+(?:\.\d+)?)\s*([kKmM])$/);
  if (short) return `$${short[1]}${short[2].toUpperCase()}`;

  // A sentence with an amount in it: add "$" to amounts of 4+ digits that don't have one
  return t.replace(/(^|[^$\d.,])(\d{1,3}(?:,\d{3})+|\d{4,})(?![\d,])/g, (_m, before: string, amount: string) => {
    return `${before}$${amount}`;
  });
}

export function priceLabel(args: {
  method: string | null;
  askingPrice: number | null;
  priceText: string | null;
  beoAmount: number | null;
  tenderCloseAt: string | null;
}) {
  switch (args.method) {
    case "asking_price":
      return args.askingPrice != null ? nzd(args.askingPrice) : "Price by negotiation";
    case "beo":
      return args.beoAmount != null ? `BEO ${nzd(args.beoAmount)}` : "Buyer enquiry over";
    case "tender":
      return args.tenderCloseAt
        ? `Tender closes ${new Date(args.tenderCloseAt).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland" })}`
        : "Tender";
    case "negotiation":
    default:
      return cleanPriceText(args.priceText) ?? "Price by negotiation";
  }
}

export function summaryLine(b: number | null, ba: number | null, p: number | null) {
  const parts = [];
  if (b != null) parts.push(`${b} bed`);
  if (ba != null) parts.push(`${ba} bath`);
  if (p != null) parts.push(`${p} parking`);
  return parts.join(" · ");
}
