// Guards the wiring and the wording CRM C2C adds. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("CRM C2C wiring", () => {
  it("the contacts page shows duplicate suggestions", () => {
    const page = read("src/app/(authenticated)/account/contacts/page.tsx");
    expect(page).toContain("<DuplicateSuggestions />");
    expect(page).toContain('import DuplicateSuggestions from "@/components/crm/DuplicateSuggestions";');
  });

  it("each buyer profile shows the activity timeline", () => {
    const page = read("src/app/(authenticated)/account/contacts/[listing]/[kind]/[id]/page.tsx");
    expect(page).toContain("<ContactTimeline listing={listing} kind={kind} id={id} />");
  });

  it("the viewings page lets the seller record attendance", () => {
    expect(read("src/app/(authenticated)/account/listings/[id]/viewings/page.tsx")).toContain("<PastViewingsSection listingId={listing.id} />");
  });

  it("buyers are told on the booking form that attendance may be recorded", () => {
    expect(read("src/components/listings/viewings/BookViewings.tsx")).toContain("The seller may also record whether you attended.");
  });

  it("buyers are told that document access can be seen by sellers they have contacted", () => {
    expect(read("src/components/listings/documents/ListingDocuments.tsx")).toContain("they can see when access to a document was authorised for your account");
  });
});

describe("CRM C2C wording and privacy", () => {
  const timeline = read("src/components/crm/ContactTimeline.tsx");
  const duplicates = read("src/components/crm/DuplicateSuggestions.tsx");
  const server = read("src/lib/crm/activity-server.ts");
  const actions = read("src/lib/crm/activity-actions.ts");

  it("the timeline says access authorised is not proof of reading", () => {
    expect(timeline).toContain("does not show that they opened or read it");
    expect(timeline).toContain("does not show which pages they looked at");
  });

  it("the timeline shows counts, not a score", () => {
    expect(timeline).not.toMatch(/score|hot buyer|warm buyer/i);
  });

  it("duplicate suggestions say nothing is merged and private emails are not used", () => {
    expect(duplicates).toContain("Nothing is merged");
    expect(duplicates).toContain("private account email is never used");
  });

  it("reads go through the database functions that check ownership", () => {
    expect(server).toContain('rpc("vh_contact_timeline"');
    expect(server).toContain('rpc("vh_contact_match_data"');
    expect(actions).toContain('rpc("vh_mark_viewing_attendance"');
    expect(actions).toContain('rpc("vh_set_contact_link"');
  });

  it("the server actions only export async functions, as Next.js requires", () => {
    expect(/^export (?!async function)/m.test(actions)).toBe(false);
  });

  it("the attendance action never sends a buyer or seller id chosen by the browser", () => {
    const fn = actions.slice(actions.indexOf("export async function markViewingAttendance"), actions.indexOf("export async function setContactLink"));
    expect(fn).toContain("p_viewing: viewingId");
    expect(fn).not.toContain("p_seller");
    expect(fn).not.toContain("p_buyer");
  });

  it("a redirect is never swallowed by a try and catch", () => {
    const fn = actions.slice(actions.indexOf("export async function setContactLink"));
    expect(fn).not.toContain("try {");
  });
});
