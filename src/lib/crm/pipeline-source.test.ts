// Guards the wiring, wording and safety of CRM D. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("CRM D wiring", () => {
  const page = read("src/app/(authenticated)/account/pipeline/page.tsx");
  const view = read("src/components/crm/PipelineView.tsx");
  const cron = read("src/app/api/cron/crm-reminders/route.ts");
  const actions = read("src/components/crm/RecommendedActions.tsx");
  const profile = read("src/app/(authenticated)/account/contacts/[listing]/[kind]/[id]/page.tsx");

  it("the pipeline page shows the pipeline with the new parts around it", () => {
    expect(page).toContain("<PipelineWithExtras data={data as PipelineData} />");
    expect(page).toContain('import PipelineWithExtras from "@/components/crm/PipelineWithExtras";');
    expect(page).not.toContain("<PipelineView ");
  });
  it("the existing pipeline view keeps working and gains the interest label and lost reason", () => {
    expect(view).toContain('import InterestPill from "./InterestPill";');
    expect(view).toContain('import LostReasonPicker from "./LostReasonPicker";');
    expect(view).toContain("<InterestPill lead={lead} />");
    expect(view).toContain("<InterestPill lead={l} />");
    expect(view).toContain("lost_reason?: string | null;");
    expect(view).toContain("<LeadEmailComposer");
    expect(view).toContain("updateLead");
  });
  it("the lost reason is asked for only when the stage is lost", () => {
    expect(view).toContain('{lead.stage === "lost" ? <LostReasonPicker');
    expect(view.indexOf("<LostReasonPicker")).toBeLessThan(view.indexOf("<LeadEmailComposer"));
  });
  it("the daily reminder uses the new function, falls back to the original, and is still protected", () => {
    expect(cron).toContain('supabaseAdmin.rpc("vh_due_reminders_all")');
    expect(cron).toContain('supabaseAdmin.rpc("crm_due_reminders")');
    expect(cron).toContain('usedAllTasks ? "vh_mark_reminded_all" : "crm_mark_reminded"');
    expect(cron).toContain("if (!authorised(req))");
  });
  it("recommendations get an Add as task button, but not once hidden", () => {
    expect(actions).toContain('import AddAsTaskButton from "./AddAsTaskButton";');
    expect(actions).toContain("{hidden ? null : <AddAsTaskButton");
    expect(actions).toContain("<RecommendationControls");
  });
  it("each contact profile shows the stage history after the interest score", () => {
    expect(profile).toContain("<StageHistory listing={listing} kind={kind} id={id} />");
    expect(profile.indexOf("<InterestCard")).toBeLessThan(profile.indexOf("<StageHistory"));
  });
});

describe("CRM D safety", () => {
  const files = {
    actions: read("src/lib/crm/pipeline-actions.ts"),
    server: read("src/lib/crm/pipeline-server.ts"),
    logic: read("src/lib/crm/pipeline.ts"),
    rules: read("src/components/crm/TaskRulesPanel.tsx"),
    addTask: read("src/components/crm/AddAsTaskButton.tsx"),
    other: read("src/components/crm/OtherContactsPipeline.tsx"),
    lost: read("src/components/crm/LostReasonPicker.tsx"),
    history: read("src/components/crm/StageHistory.tsx"),
    wrapper: read("src/components/crm/PipelineWithExtras.tsx"),
  };

  it("nothing here can send an email or a message to a buyer", () => {
    for (const [name, code] of Object.entries(files)) {
      expect(code, name).not.toMatch(/sendEmail|emailUser|resend\.com|api\.resend|send_listing_message|start_listing_enquiry|fetch\(/);
    }
  });
  it("every change goes through a database function that checks ownership", () => {
    for (const fn of ["vh_set_contact_stage", "vh_set_lost_reason", "vh_add_contact_task", "vh_set_contact_task_done", "vh_delete_contact_task", "vh_set_task_rule"]) {
      expect(files.actions).toContain(fn);
    }
    expect(files.server).toContain('rpc("vh_pipeline_extras")');
  });
  it("the actions never take a seller id from the browser", () => {
    expect(files.actions).not.toContain("p_seller");
    expect(files.actions).not.toContain("seller_id");
  });
  it("server actions only export async functions, as Next.js requires", () => {
    expect(/^export (?!async function)/m.test(files.actions)).toBe(false);
  });
  it("the logic module is plain code with no database or browser access", () => {
    expect(files.logic).not.toMatch(/supabase|server-only|next\/|fetch\(/);
  });
  it("registered buyers' tasks still go through the existing task function", () => {
    expect(files.logic).toContain("NATIVE_KEYS");
  });
  it("the seller is told automatic tasks are private and nothing is sent to buyers", () => {
    expect(files.rules).toContain("Nothing is ever sent to a buyer");
  });
  it("email contacts are described as unverified, with no score claimed for them", () => {
    expect(files.other).toContain("Their sender details are unverified");
    expect(files.other).not.toMatch(/interest score|guide score/i);
  });
  it("the history says automatic stage changes are not recorded", () => {
    expect(files.history).toContain("Automatic stage changes are not listed");
  });
  it("the extras never stop the pipeline from showing", () => {
    expect(files.wrapper).toContain("Some pipeline details could not be loaded");
    expect(files.server).toContain("NEXT_REDIRECT");
    expect(files.server).toContain("failed = true");
  });
  it("Add as task is hidden for suggestions that are not about one buyer", () => {
    expect(files.addTask).toContain("if (!target) return null;");
  });
  it("lost reasons are private to the seller", () => {
    expect(files.lost).toContain("only you see this");
  });
});
