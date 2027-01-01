// Guards the wiring, the wording and the fairness of CRM C3. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("CRM C3 wiring", () => {
  it("the contacts page lists buyer interest", () => {
    const page = read("src/app/(authenticated)/account/contacts/page.tsx");
    expect(page).toContain("<BuyerInterestList />");
    expect(page).toContain("<DuplicateSuggestions />");
  });

  it("each buyer profile shows the interest score before the activity timeline", () => {
    const page = read("src/app/(authenticated)/account/contacts/[listing]/[kind]/[id]/page.tsx");
    expect(page).toContain("<InterestCard listing={listing} kind={kind} id={id} />");
    expect(page.indexOf("<InterestCard")).toBeLessThan(page.indexOf("<ContactTimeline"));
  });

  it("the old promise that scoring was still to come is gone", () => {
    expect(read("src/app/(authenticated)/account/contacts/[listing]/[kind]/[id]/page.tsx")).not.toContain("Automated scoring will follow");
  });
});

describe("CRM C3 wording", () => {
  const card = read("src/components/crm/InterestCard.tsx");
  const list = read("src/components/crm/BuyerInterestList.tsx");
  const lib = read("src/lib/crm/interest.ts");

  it("the card says the score is a guide and not a prediction", () => {
    expect(card).toContain("SCORE_DISCLAIMER");
    expect(lib).toContain("does not predict whether they will buy");
  });

  it("the level is shown before the number, and the number is called a guide", () => {
    expect(card.indexOf("levelLabel(e.level")).toBeLessThan(card.indexOf("Guide score"));
  });

  it("the card explains the reasons, not just the result", () => {
    expect(card).toContain("Why");
    expect(card).toContain("Reduced to");
  });

  it("the list says it is not a prediction", () => {
    expect(list).toContain("not a prediction");
  });

  it("email and manually added contacts are not given an automatic score", () => {
    expect(card).toContain("There is no automatic score for this contact");
  });
});

describe("CRM C3 fairness and safety", () => {
  const lib = read("src/lib/crm/interest.ts");
  const server = read("src/lib/crm/interest-server.ts");
  const actions = read("src/lib/crm/interest-actions.ts");

  it("the scoring rules never mention anything about who a buyer is", () => {
    expect(lib).not.toMatch(/\b(age|gender|ethnic\w*|nationality|income|disability|religion|family|surname|postcode)\b/i);
  });

  it("scores are worked out from what the buyer did, and buyer names are used only for display", () => {
    expect(server).toContain('rpc("vh_listing_signals"');
    expect(server).not.toMatch(/profiles|full_name.*score/i);
  });

  it("overrides go through the database function that checks ownership", () => {
    expect(actions).toContain('rpc("vh_set_interest_override"');
  });

  it("the override action never takes a seller id from the browser", () => {
    expect(actions).not.toContain("p_seller");
    expect(actions).not.toContain("seller_id");
  });

  it("server actions only export async functions, as Next.js requires", () => {
    expect(/^export (?!async function)/m.test(actions)).toBe(false);
  });

  it("the override reason is limited in length", () => {
    expect(actions).toContain("MAX_REASON");
  });
});
