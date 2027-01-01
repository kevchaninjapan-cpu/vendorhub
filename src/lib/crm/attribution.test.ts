import { describe, expect, it } from "vitest";
import {
  ATTRIBUTION_NOTES,
  CHANNEL_LABELS,
  MIN_SAMPLE,
  buildPeople,
  channelKey,
  channelLabel,
  csvCell,
  filterPeople,
  marketingHref,
  normaliseAttribution,
  parseListing,
  parsePeriod,
  percent,
  summarise,
  toCsv,
  type AttrContact,
  type AttrLink,
  type AttrListing,
  type AttrRaw,
} from "./attribution";

const u = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const NOW = new Date("2027-01-15T00:00:00Z");
const D = 86_400_000;
const ago = (days: number) => new Date(NOW.getTime() - days * D).toISOString();
const L1 = u(1);
const L2 = u(2);
const listings: AttrListing[] = [
  { id: L1, title: "12 Queen Street", tier: "pro", status: "live" },
  { id: L2, title: "5 King Street", tier: "starter", status: "live" },
];
const c = (over: Partial<AttrContact> = {}): AttrContact => ({
  listing_id: L1, kind: "native", contact_id: u(10), source: "vendorhub", first_at: ago(5),
  booked: false, viewed: false, offered: false, accepted: false, stage: null, lost: false, lost_reason: null, ...over,
});
const raw = (contacts: AttrContact[], links: AttrLink[] = [], ls: AttrListing[] = listings): AttrRaw => ({ listings: ls, contacts, links });
const link = (a: [AttrContact["kind"], number], b: [AttrContact["kind"], number], listing = L1): AttrLink => ({ listing_id: listing, a_kind: a[0], a_id: u(a[1]), b_kind: b[0], b_id: u(b[1]) });

describe("channels", () => {
  it("has a label for every source the database can record", () => {
    for (const k of ["direct", "trade_me", "facebook", "instagram", "google", "print", "open_home", "other", "phone", "referral", "word_of_mouth", "vendorhub"]) {
      expect(CHANNEL_LABELS[k]).toBeTruthy();
    }
  });
  it("treats an unknown source as other", () => {
    expect(channelKey("facebook")).toBe("facebook");
    expect(channelKey("myspace")).toBe("other");
    expect(channelKey(null)).toBe("other");
    expect(channelLabel("trade_me")).toBe("Trade Me");
    expect(channelLabel("nonsense")).toBe("Other");
  });
});

describe("reading what the database returns", () => {
  it("copes with nothing at all", () => {
    expect(normaliseAttribution(null)).toEqual({ listings: [], contacts: [], links: [] });
    expect(normaliseAttribution({ listings: "x", contacts: 5, links: {} })).toEqual({ listings: [], contacts: [], links: [] });
  });
  it("drops rows with a bad id or kind, and tidies the rest", () => {
    const n = normaliseAttribution({
      listings: [{ id: L1, title: "", tier: "pro", status: "live" }, { id: "nope" }],
      contacts: [
        { listing_id: L1, kind: "external", contact_id: u(3), source: "myspace", first_at: "", booked: "yes", stage: "" },
        { listing_id: L1, kind: "admin", contact_id: u(4) },
        { listing_id: "x", kind: "native", contact_id: u(5) },
      ],
      links: [{ listing_id: L1, a_kind: "native", a_id: u(1), b_kind: "external", b_id: u(2) }, { listing_id: L1, a_kind: "native", a_id: "bad", b_kind: "external", b_id: u(2) }],
    });
    expect(n.listings).toEqual([{ id: L1, title: "Listing", tier: "pro", status: "live" }]);
    expect(n.contacts.length).toBe(1);
    expect([n.contacts[0].source, n.contacts[0].first_at, n.contacts[0].booked, n.contacts[0].stage]).toEqual(["other", null, false, null]);
    expect(n.links.length).toBe(1);
  });
});

describe("how far each person got", () => {
  const reached = (over: Partial<AttrContact>) => buildPeople(raw([c(over)]))[0].reached;
  it("a registered buyer is placed by what they did", () => {
    expect(reached({})).toBe(1);
    expect(reached({ booked: true })).toBe(2);
    expect(reached({ booked: true, viewed: true })).toBe(3);
    expect(reached({ viewed: true, offered: true })).toBe(4);
    expect(reached({ offered: true, accepted: true })).toBe(5);
  });
  it("an email or added contact is placed by the stage the seller set", () => {
    const by = (stage: string | null) => reached({ kind: "external", stage });
    expect([null, "enquired", "viewing_booked", "viewed", "offer_made", "negotiating", "accepted", "lost"].map(by)).toEqual([1, 1, 2, 3, 4, 4, 5, 1]);
  });
  it("an unknown stage counts as contacted only", () => {
    expect(reached({ kind: "manual", stage: "mystery" })).toBe(1);
  });
  it("viewings and offers are counted for Pro and Elite listings only", () => {
    const p = buildPeople(raw([c({ contact_id: u(1) }), c({ listing_id: L2, contact_id: u(2) })]));
    expect(p.map((x) => [x.listingId, x.tracked]).sort()).toEqual([[L1, true], [L2, false]]);
  });
});

describe("contacts confirmed as the same person", () => {
  const email = c({ kind: "external", contact_id: u(20), source: "facebook", first_at: ago(10), stage: "enquired" });
  const buyer = c({ kind: "native", contact_id: u(21), source: "vendorhub", first_at: ago(5), offered: true, viewed: true, booked: true });

  it("counts two contacts as two people until the seller links them", () => {
    expect(buildPeople(raw([email, buyer])).length).toBe(2);
  });
  it("counts them once, under the channel of their first contact, at the furthest stage", () => {
    const p = buildPeople(raw([email, buyer], [link(["external", 20], ["native", 21])]));
    expect(p.length).toBe(1);
    expect([p[0].source, p[0].reached, p[0].memberCount]).toEqual(["facebook", 4, 2]);
    expect(p[0].firstAt).toBe(Date.parse(ago(10)));
  });
  it("works whichever way round the link is given", () => {
    const p = buildPeople(raw([email, buyer], [link(["native", 21], ["external", 20])]));
    expect([p.length, p[0].source]).toEqual([1, "facebook"]);
  });
  it("ignores a link to a contact that is not there, or that sits on another listing", () => {
    expect(buildPeople(raw([email, buyer], [link(["external", 20], ["native", 99])])).length).toBe(2);
    const other = c({ listing_id: L2, kind: "native", contact_id: u(21) });
    expect(buildPeople(raw([email, other], [link(["external", 20], ["native", 21])])).length).toBe(2);
  });
  it("joins a chain of links into one person", () => {
    const third = c({ kind: "manual", contact_id: u(22), source: "phone", first_at: ago(20) });
    const p = buildPeople(raw([email, buyer, third], [link(["external", 20], ["native", 21]), link(["native", 21], ["manual", 22])]));
    expect([p.length, p[0].source, p[0].memberCount]).toEqual([1, "phone", 3]);
  });
  it("gives the same answer whatever order the rows arrive in", () => {
    const a = buildPeople(raw([email, buyer], [link(["external", 20], ["native", 21])]));
    const b = buildPeople(raw([buyer, email], [link(["native", 21], ["external", 20])]));
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });
  it("when two first contacts share a time, an email or added contact comes first", () => {
    const t = ago(7);
    const p = buildPeople(raw([c({ contact_id: u(31), kind: "native", first_at: t }), c({ contact_id: u(30), kind: "external", source: "trade_me", first_at: t })], [link(["external", 30], ["native", 31])]));
    expect(p[0].source).toBe("trade_me");
  });
  it("uses a contact with a known time as the first, ahead of one with no time", () => {
    const p = buildPeople(raw([c({ contact_id: u(40), kind: "external", source: "google", first_at: null }), c({ contact_id: u(41), kind: "native", first_at: ago(3) })], [link(["external", 40], ["native", 41])]));
    expect([p[0].source, p[0].firstAt]).toEqual(["vendorhub", Date.parse(ago(3))]);
  });
});

describe("lost", () => {
  it("a lost contact is lost, with the reason the seller gave", () => {
    const p = buildPeople(raw([c({ lost: true, lost_reason: "price" })]))[0];
    expect([p.lost, p.lostReason]).toEqual([true, "price"]);
  });
  it("is not lost if the same person also has an accepted offer", () => {
    const p = buildPeople(raw([c({ kind: "external", contact_id: u(50), stage: "lost", lost: true, lost_reason: "price" }), c({ contact_id: u(51), accepted: true })], [link(["external", 50], ["native", 51])]))[0];
    expect([p.lost, p.lostReason, p.reached]).toEqual([false, null, 5]);
  });
  it("takes the reason from whichever linked contact gave one", () => {
    const p = buildPeople(raw([c({ kind: "external", contact_id: u(60), first_at: ago(9), lost: true }), c({ contact_id: u(61), lost_reason: "finance", lost: true })], [link(["external", 60], ["native", 61])]))[0];
    expect(p.lostReason).toBe("finance");
  });
  it("ignores a saved reason when the person is no longer lost", () => {
    expect(buildPeople(raw([c({ lost: false, lost_reason: "price" })]))[0].lostReason).toBeNull();
  });
});

describe("periods and listings", () => {
  const people = buildPeople(raw([c({ contact_id: u(70), first_at: ago(10) }), c({ contact_id: u(71), first_at: ago(40) }), c({ listing_id: L2, contact_id: u(72), first_at: ago(2) }), c({ contact_id: u(73), first_at: null })]));
  it("keeps everyone for all time, including people with no known date", () => {
    expect(filterPeople(people, { days: null, listingId: null, now: NOW }).length).toBe(4);
  });
  it("keeps only people whose first contact is inside the period, and drops undated people", () => {
    expect(filterPeople(people, { days: 30, listingId: null, now: NOW }).length).toBe(2);
    expect(filterPeople(people, { days: 365, listingId: null, now: NOW }).length).toBe(3);
  });
  it("can be limited to one listing", () => {
    expect(filterPeople(people, { days: null, listingId: L2, now: NOW }).length).toBe(1);
    expect(filterPeople(people, { days: 30, listingId: L1, now: NOW }).length).toBe(1);
  });
});

describe("the channel table", () => {
  const data = raw([
    c({ kind: "manual", contact_id: u(101), source: "facebook", stage: "enquired" }),
    c({ kind: "manual", contact_id: u(102), source: "facebook", stage: "viewed" }),
    c({ contact_id: u(103), source: "facebook", booked: true, viewed: true, offered: true, lost: true, lost_reason: "price" }),
    c({ contact_id: u(104), accepted: true }),
    c({ contact_id: u(105), booked: true }),
    c({ listing_id: L2, kind: "manual", contact_id: u(106), source: "trade_me", stage: "viewed" }),
  ]);
  const s = summarise(buildPeople(data));
  const row = (ch: string) => s.rows.find((r) => r.channel === ch);

  it("lists channels by how many people they brought, largest first", () => {
    expect(s.rows.map((r) => [r.channel, r.people])).toEqual([["facebook", 3], ["vendorhub", 2], ["trade_me", 1]]);
  });
  it("counts how far people got, for each channel", () => {
    expect([row("facebook")?.booked, row("facebook")?.viewed, row("facebook")?.offered, row("facebook")?.accepted, row("facebook")?.lost]).toEqual([2, 2, 1, 0, 1]);
    expect([row("vendorhub")?.booked, row("vendorhub")?.viewed, row("vendorhub")?.offered, row("vendorhub")?.accepted, row("vendorhub")?.lost]).toEqual([2, 1, 1, 1, 0]);
  });
  it("counts people on a Starter listing, but not their viewings or offers", () => {
    expect([row("trade_me")?.people, row("trade_me")?.tracked, row("trade_me")?.viewed]).toEqual([1, 0, 0]);
  });
  it("adds up the totals", () => {
    expect(s.total).toEqual({ channel: "all", label: "All channels", people: 6, tracked: 5, booked: 4, viewed: 3, offered: 2, accepted: 1, lost: 1 });
    expect(s.anyUntracked).toBe(true);
  });
  it("lists lost reasons, and says how many gave none", () => {
    expect(s.lostReasons).toEqual([{ key: "price", label: "Price was too high", count: 1 }]);
    expect(s.noReason).toBe(0);
    const more = summarise(buildPeople(raw([c({ contact_id: u(1), lost: true }), c({ contact_id: u(2), lost: true, lost_reason: "rude" }), c({ contact_id: u(3), lost: true, lost_reason: "finance" }), c({ contact_id: u(4), lost: true, lost_reason: "finance" }), c({ contact_id: u(5), lost: true, lost_reason: "price" })])));
    expect(more.lostReasons.map((r) => [r.key, r.count])).toEqual([["finance", 2], ["price", 1]]);
    expect(more.noReason).toBe(2);
  });
  it("does not count lost buyers on a Starter listing", () => {
    const st = summarise(buildPeople(raw([c({ listing_id: L2, lost: true, lost_reason: "price" })])));
    expect([st.total.lost, st.lostReasons, st.noReason]).toEqual([0, [], 0]);
  });
  it("says nothing is untracked when every listing is Pro or Elite", () => {
    expect(summarise(buildPeople(raw([c({})]))).anyUntracked).toBe(false);
  });
  it("copes with no people at all", () => {
    const e = summarise([]);
    expect([e.rows, e.total.people, e.lostReasons, e.anyUntracked]).toEqual([[], 0, [], false]);
  });
});

describe("percentages", () => {
  it("are shown only when there are enough people", () => {
    expect(MIN_SAMPLE).toBe(10);
    expect(percent(1, 9)).toBeNull();
    expect(percent(5, 10)).toBe(50);
    expect(percent(1, 12)).toBe(8);
    expect(percent(2, 3)).toBeNull();
    expect(percent(0, 0)).toBeNull();
    expect(percent(0, 25)).toBe(0);
  });
});

describe("export", () => {
  it("quotes cells and blocks formulas", () => {
    expect(csvCell("Facebook")).toBe("Facebook");
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell("=1+1")).toBe("'=1+1");
    expect(csvCell("@cmd")).toBe("'@cmd");
    expect(csvCell("-5")).toBe("'-5");
    expect(csvCell(12)).toBe("12");
  });
  it("writes the channel table and a total row", () => {
    const s = summarise(buildPeople(raw([c({ kind: "manual", contact_id: u(1), source: "facebook", stage: "viewed" })])));
    expect(toCsv(s)).toBe("Channel,People,Counted for viewings and offers,Viewing booked,Viewed,Offer made,Offer accepted,Lost\r\nFacebook,1,1,1,1,0,0,0\r\nAll channels,1,1,1,1,0,0,0\r\n");
  });
  it("holds no names or contact details", () => {
    expect(toCsv(summarise(buildPeople(raw([c({})]))))).not.toMatch(/@|\d{3}[- ]?\d{3}/);
  });
});

describe("page settings", () => {
  it("reads the period, and falls back to all time", () => {
    expect([parsePeriod("90"), parsePeriod("30"), parsePeriod("7"), parsePeriod(undefined), parsePeriod(["90"])]).toEqual(["90", "30", "all", "all", "all"]);
  });
  it("accepts only a listing the seller owns", () => {
    expect(parseListing(L1, listings)).toBe(L1);
    expect(parseListing(u(99), listings)).toBeNull();
    expect(parseListing("../../etc", listings)).toBeNull();
    expect(parseListing(undefined, listings)).toBeNull();
  });
  it("builds links that keep the choices", () => {
    expect(marketingHref("all", null)).toBe("/account/marketing");
    expect(marketingHref("90", null)).toBe("/account/marketing?period=90");
    expect(marketingHref("30", L1)).toBe(`/account/marketing?period=30&listing=${L1}`);
    expect(marketingHref("all", "junk")).toBe("/account/marketing");
    expect(marketingHref("90", null, "/account/marketing/export")).toBe("/account/marketing/export?period=90");
  });
  it("explains what a channel means, and that it does not prove where someone found the home", () => {
    expect(ATTRIBUTION_NOTES.join(" ")).toContain("does not prove where they found your home");
    expect(ATTRIBUTION_NOTES.length).toBe(5);
  });
});
