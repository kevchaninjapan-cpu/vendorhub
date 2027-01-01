import PipelineView, { type PipelineData } from "./PipelineView";
import OtherContactsPipeline from "./OtherContactsPipeline";
import TaskRulesPanel from "./TaskRulesPanel";
import { getPipelineExtension } from "@/lib/crm/pipeline-server";
import { mergePipelineLeads } from "@/lib/crm/pipeline";

// The buyer pipeline with CRM D added around it: each registered buyer's interest level and lost reason,
// the switches for automatic follow-up tasks, and a section for email and added contacts.
// The existing pipeline is shown even if any of the extras cannot be loaded.
export default async function PipelineWithExtras({ data }: { data: PipelineData }) {
  const ext = await getPipelineExtension();
  const merged: PipelineData = { ...data, leads: mergePipelineLeads(data.leads, ext.interest, ext.lost) };
  const anyFull = data.listings.some((l) => l.full);

  return (
    <div className="space-y-6">
      {ext.failed ? (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm">
          Some pipeline details could not be loaded. If you have not yet applied the CRM D database script, do that first.
        </p>
      ) : null}
      {anyFull ? <TaskRulesPanel settings={ext.settings} /> : null}
      <PipelineView data={merged} />
      <OtherContactsPipeline extras={ext.extras} />
    </div>
  );
}
