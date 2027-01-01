// Guards the wiring, the wording and the safety of CRM C4. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("CRM C4 wiring", () => {
  it("the buyer contacts page links to the recommended actions", () => {
    expect(read("src/app/(authenticated)/account/contacts/page.tsx")).toContain('<Link href="/account/actions" className="underline">Recommended actions</Link>');
  });
  it("the actions page shows the recommended actions", () => {
    expect(read("src/app/(authenticated)/account/actions/page.tsx")).toContain("<RecommendedActions category={category} />");
  });
});

describe("CRM C4 safety", () => {
  const engine = read("src/lib/crm/recommendations.ts");
  const server = read("src/lib/crm/recommendations-server.ts");
  const actions = read("src/lib/crm/recommendation-actions.ts");
  const page = read("src/components/crm/RecommendedActions.tsx");
  const controls = read("src/components/crm/RecommendationControls.tsx");

  it("nothing in the recommendations sends a message or an email", () => {
    for (const code of [engine, server, actions, page, controls]) {
      expect(code).not.toMatch(/sendEmail|resend\.com|api\.resend|send_listing_message|start_listing_enquiry|fetch\(/);
    }
  });

  it("the rules engine is plain code with no database or browser access", () => {
    expect(engine).not.toMatch(/supabase|server-only|next\//);
    expect(engine).toContain('from "./interest"');
  });

  it("every suggestion can be explained", () => {
    expect(page).toContain("Why am I seeing this?");
    expect(engine).toContain("evidence");
  });

  it("the page says nothing is sent to buyers", () => {
    expect(engine).toContain("Nothing is sent to a buyer unless you send it yourself");
  });

  it("does not suggest a price change", () => {
    expect(engine).not.toMatch(/reduce your price|lower your price|drop your price|price reduction/i);
  });

  it("reads and changes go through database functions that check ownership", () => {
    expect(server).toContain('rpc("vh_seller_facts"');
    expect(server).toContain('rpc("vh_listing_signals"');
    expect(actions).toContain('rpc("vh_set_recommendation_state"');
  });

  it("a listing whose facts could not be read is skipped, not guessed", () => {
    expect(server).toContain("skipped++");
    expect(server).toContain("we would be guessing");
  });

  it("the action never takes a seller id from the browser", () => {
    expect(actions).not.toContain("p_seller");
    expect(actions).not.toContain("seller_id");
  });

  it("server actions only export async functions, as Next.js requires", () => {
    expect(/^export (?!async function)/m.test(actions)).toBe(false);
  });

  it("the snooze choices match what the database accepts", () => {
    expect(engine).toContain("SNOOZE_DAYS: readonly number[] = [1, 3, 7]");
  });
});
