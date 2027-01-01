import { describe, expect, it } from "vitest";
import {
  computeScore,
  decayFactor,
  effectiveLevel,
  groupSignals,
  isOverrideActive,
  isOverrideDays,
  isOverrideLevel,
  levelForScore,
  levelLabel,
  topReasons,
  SCORE_DISCLAIMER,
  type OverrideRow,
  type Signal,
} from "./interest";

const NOW = new Date("2027-01-15T00:00:00Z");
const DAY = 86_400_000;
const at = (msAgo: number) => new Date(NOW.getTime() - msAgo).toISOString();
const sig = (signal: string, msAgo: number, over: Partial<Signal> = {}): Signal => ({
  contact_id: "b1",
  signal,
  happened_at: at(msAgo),
  label: null,
  state: null,
  is_counter: null,
  ...over,
});
const msg = (msAgo: number) => sig("message", msAgo);
const doc = (kind: string, msAgo: number) => sig("document", msAgo, { label: kind });
const view = (msAgo: number, label: "open_home" | "private", state: string) => sig("viewing", msAgo, { label, state });
const offer = (msAgo: number, state: string, is_counter = false) => sig("offer", msAgo, { state, is_counter });
const pts = (s: Signal[]) => computeScore(s, NOW).score;

describe("levels", () => {
  it("uses the agreed thresholds", () => {
    expect([0, 19].map(levelForScore)).toEqual(["none", "none"]);
    expect([20, 39].map(levelForScore)).toEqual(["cold", "cold"]);
    expect([40, 69].map(levelForScore)).toEqual(["warm", "warm"]);
    expect([70, 100].map(levelForScore)).toEqual(["hot", "hot"]);
  });

  it("words the levels for sellers", () => {
    expect(levelLabel("hot")).toBe("Hot");
    expect(levelLabel("none")).toBe("Not enough activity yet");
    expect(levelLabel("none", "override")).toBe("Unclassified");
  });
});

describe("no activity", () => {
  it("scores nothing and explains nothing", () => {
    const s = computeScore([], NOW);
    expect(s.score).toBe(0);
    expect(s.level).toBe("none");
    expect(s.items).toEqual([]);
    expect(s.decay.daysSinceActivity).toBeNull();
  });

  it("ignores signals with an unreadable date", () => {
    expect(computeScore([sig("message", 0, { happened_at: "not a date" })], NOW).score).toBe(0);
  });
});

describe("messages", () => {
  it("gives 8 for a first message", () => {
    expect(pts([msg(DAY)])).toBe(8);
  });

  it("gives 8, 4 and 3 for the first three, then 1 each", () => {
    expect(pts([msg(DAY), msg(2 * DAY)])).toBe(12);
    expect(pts([msg(DAY), msg(2 * DAY), msg(3 * DAY)])).toBe(15);
    expect(pts([msg(DAY), msg(2 * DAY), msg(3 * DAY), msg(4 * DAY)])).toBe(16);
  });

  it("counts messages sent within 30 minutes as one", () => {
    expect(pts([msg(DAY), msg(DAY - 60_000), msg(DAY - 600_000)])).toBe(8);
  });

  it("counts a message 30 minutes later as a new one", () => {
    expect(pts([msg(DAY), msg(DAY - 30 * 60_000)])).toBe(12);
  });

  it("tops out at 20 however many messages are sent", () => {
    const many = Array.from({ length: 30 }, (_, i) => msg(DAY + i * 3 * 3_600_000));
    expect(pts(many)).toBe(20);
    const c = computeScore(many, NOW).categories.find((x) => x.key === "communications");
    expect(c?.raw).toBe(20);
    expect(c?.capped).toBe(false);
  });
});

describe("documents", () => {
  it("scores each kind once, however often it was opened", () => {
    expect(pts([doc("lim", DAY), doc("lim", 2 * DAY), doc("lim", 3 * DAY)])).toBe(8);
  });

  it("adds different kinds", () => {
    expect(pts([doc("lim", DAY), doc("title", DAY), doc("building_report", DAY)])).toBe(21);
  });

  it("caps documents at 25", () => {
    const all = ["lim", "title", "building_report", "pir", "seller_disclosure", "draft_sale_agreement"].map((k) => doc(k, DAY));
    expect(pts(all)).toBe(25);
  });

  it("treats the old and new sale agreement names as one document", () => {
    expect(pts([doc("draft_sale_agreement", DAY), doc("sale_purchase_agreement", DAY)])).toBe(10);
  });

  it("counts all body corporate documents as one group", () => {
    expect(pts([doc("ltmp", DAY), doc("body_corp_rules", DAY), doc("unit_plan", DAY)])).toBe(6);
  });

  it("gives unlisted documents 1 each, up to 3", () => {
    expect(pts([doc("rates", DAY), doc("solar_docs", DAY)])).toBe(2);
    expect(pts(["a", "b", "c", "d", "e"].map((k) => doc(k, DAY)))).toBe(3);
  });

  it("labels what was opened", () => {
    expect(computeScore([doc("lim", DAY)], NOW).items[0].text).toBe("Document access authorised: LIM report");
  });
});

describe("viewings", () => {
  it("gives 8 for booking an open home and 20 once they attend", () => {
    expect(pts([view(DAY, "open_home", "unrecorded")])).toBe(8);
    expect(pts([view(DAY, "open_home", "attended")])).toBe(20);
  });

  it("gives 10 for asking, 5 for a confirmed booking and 15 for attending a private viewing", () => {
    const ask = sig("viewing_request", 2 * DAY, { state: "confirmed" });
    expect(pts([ask])).toBe(10);
    expect(pts([ask, view(DAY, "private", "unrecorded")])).toBe(15);
    expect(pts([ask, view(DAY, "private", "attended")])).toBe(30);
  });

  it("does not count a request that was declined, withdrawn or expired", () => {
    for (const state of ["declined", "withdrawn", "expired"]) expect(pts([sig("viewing_request", DAY, { state })])).toBe(0);
  });

  it("adds 10 for a second attended viewing on a different day, within the cap of 30", () => {
    const two = [view(3 * DAY, "open_home", "attended"), view(DAY, "open_home", "attended")];
    expect(pts(two)).toBe(30);
    expect(computeScore(two, NOW).categories.find((c) => c.key === "viewings")?.raw).toBe(50);
  });

  it("does not add the second-viewing bonus for the same day", () => {
    const same = [view(DAY, "open_home", "attended"), view(DAY - 3_600_000, "private", "attended")];
    expect(computeScore(same, NOW).items.some((i) => i.text.includes("second viewing"))).toBe(false);
  });

  it("gives nothing for a cancelled viewing", () => {
    expect(pts([view(DAY, "open_home", "cancelled")])).toBe(0);
  });

  it("gives nothing for a missed viewing and takes 5 off recent points", () => {
    expect(pts([view(DAY, "open_home", "missed")])).toBe(0);
    const s = computeScore([msg(DAY), msg(2 * DAY), view(DAY, "open_home", "missed")], NOW);
    expect(s.categories.find((c) => c.key === "viewings")?.points).toBe(0);
    expect(s.items.find((i) => i.points === -5)?.text).toBe("Missed a viewing in the last 30 days");
  });

  it("does not apply the missed penalty to an old missed viewing", () => {
    const s = computeScore([view(40 * DAY, "open_home", "missed")], NOW);
    expect(s.items.some((i) => i.points === -5)).toBe(false);
  });
});

describe("offers", () => {
  it("an offer in progress scores 25 and is at least 80", () => {
    const s = computeScore([offer(DAY, "submitted")], NOW);
    expect(s.stage).toBe("offer");
    expect(s.categories.find((c) => c.key === "intent")?.points).toBe(25);
    expect(s.score).toBe(80);
    expect(s.minimumApplied).toBe(80);
    expect(s.level).toBe("hot");
  });

  it("negotiating scores 30 and is at least 90", () => {
    const s = computeScore([offer(3 * DAY, "countered"), offer(DAY, "submitted", true)], NOW);
    expect(s.stage).toBe("negotiating");
    expect(s.score).toBe(90);
  });

  it("an accepted offer scores 35 and is at least 95", () => {
    const s = computeScore([offer(2 * DAY, "countered"), offer(DAY, "accepted", true)], NOW);
    expect(s.stage).toBe("accepted");
    expect(s.score).toBe(95);
  });

  it("uses only the furthest stage", () => {
    const s = computeScore([offer(5 * DAY, "declined"), offer(DAY, "submitted")], NOW);
    expect(s.categories.find((c) => c.key === "intent")?.raw).toBe(25);
  });

  it("an offer that fell through or was withdrawn gives no offer points", () => {
    for (const state of ["declined", "withdrawn", "fell_through"]) {
      const s = computeScore([offer(DAY, state)], NOW);
      expect(s.stage).toBe("none");
      expect(s.score).toBe(0);
      expect(s.items[0].text).toBe("Made an offer that is no longer active");
    }
  });

  it("is not reduced by time while the offer is active", () => {
    const s = computeScore([offer(120 * DAY, "submitted")], NOW);
    expect(s.score).toBe(80);
    expect(s.decay.exempt).toBe(true);
    expect(s.decay.factor).toBe(1);
  });
});

describe("recent activity", () => {
  it("uses the agreed reductions", () => {
    expect([0, 7, 8, 14, 15, 30, 31, 60, 61, 90, 91].map(decayFactor)).toEqual([1, 1, 0.9, 0.9, 0.75, 0.75, 0.5, 0.5, 0.25, 0.25, 0.1]);
  });

  const busy = (msAgo: number) => [
    msg(msAgo),
    msg(msAgo + 3_600_000),
    msg(msAgo + 7_200_000),
    doc("lim", msAgo),
    doc("building_report", msAgo),
    view(msAgo, "open_home", "attended"),
  ];

  it("scores the same activity lower as it gets older", () => {
    expect(pts(busy(3 * DAY))).toBe(51);
    expect(computeScore(busy(3 * DAY), NOW).level).toBe("warm");
    expect(pts(busy(20 * DAY))).toBe(38);
    expect(computeScore(busy(20 * DAY), NOW).level).toBe("cold");
    expect(pts(busy(100 * DAY))).toBe(5);
  });

  it("counts a booked viewing still to come as happening now", () => {
    const s = computeScore([msg(40 * DAY), view(-5 * DAY, "open_home", "upcoming")], NOW);
    expect(s.decay.daysSinceActivity).toBe(0);
    expect(s.decay.factor).toBe(1);
  });
});

describe("explanations", () => {
  it("lists the biggest reasons first", () => {
    const s = computeScore([msg(DAY), doc("lim", DAY), doc("floor_plan", DAY)], NOW);
    expect(topReasons(s, 2)).toEqual(["Document access authorised: LIM report", "Wrote to you 1 time"]);
    expect(topReasons(s, 0)).toEqual([]);
  });

  it("groups signals by buyer", () => {
    const g = groupSignals([msg(1), sig("offer", 1, { contact_id: "b2" }), msg(2)]);
    expect(g.get("b1")?.length).toBe(2);
    expect(g.get("b2")?.length).toBe(1);
  });

  it("says what the score is and is not", () => {
    expect(SCORE_DISCLAIMER).toContain("does not predict whether they will buy");
  });
});

describe("seller override", () => {
  const auto = computeScore([offer(DAY, "submitted")], NOW);
  const hot: OverrideRow = { level: "hot", reason: "Told me on the phone", expires_at: null };

  it("an override with no end date stays active", () => {
    expect(isOverrideActive(hot, NOW)).toBe(true);
    expect(isOverrideActive(null, NOW)).toBe(false);
  });

  it("an override ends on its expiry date", () => {
    expect(isOverrideActive({ ...hot, expires_at: new Date(NOW.getTime() + DAY).toISOString() }, NOW)).toBe(true);
    expect(isOverrideActive({ ...hot, expires_at: new Date(NOW.getTime() - 1000).toISOString() }, NOW)).toBe(false);
    expect(isOverrideActive({ ...hot, expires_at: "garbage" }, NOW)).toBe(false);
  });

  it("an active override wins over the automatic level", () => {
    const e = effectiveLevel(computeScore([msg(DAY)], NOW), { level: "hot", reason: null, expires_at: null }, NOW);
    expect(e).toEqual({ level: "hot", source: "override", overrideActive: true, overrideExpired: false });
  });

  it("an override can set a buyer to Unclassified", () => {
    expect(effectiveLevel(auto, { level: "none", reason: null, expires_at: null }, NOW).level).toBe("none");
  });

  it("goes back to automatic once an override has expired, and says so", () => {
    const e = effectiveLevel(auto, { ...hot, level: "cold", expires_at: new Date(NOW.getTime() - 1000).toISOString() }, NOW);
    expect(e).toEqual({ level: "hot", source: "automatic", overrideActive: false, overrideExpired: true });
  });

  it("uses the automatic level when there is no override", () => {
    expect(effectiveLevel(auto, null, NOW).source).toBe("automatic");
    expect(effectiveLevel(null, null, NOW)).toEqual({ level: "none", source: "none", overrideActive: false, overrideExpired: false });
  });

  it("accepts only known override values", () => {
    expect(["auto", "hot", "warm", "cold", "none"].every(isOverrideLevel)).toBe(true);
    expect(isOverrideLevel("lost")).toBe(false);
    expect([null, 7, 14, 30].every(isOverrideDays)).toBe(true);
    expect(isOverrideDays(10)).toBe(false);
    expect(isOverrideDays("7")).toBe(false);
  });
});
