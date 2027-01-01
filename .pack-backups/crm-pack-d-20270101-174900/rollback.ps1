$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/components/crm/PipelineView.tsx', 'src/app/(authenticated)/account/pipeline/page.tsx', 'src/app/api/cron/crm-reminders/route.ts', 'src/components/crm/RecommendedActions.tsx', 'src/app/(authenticated)/account/contacts/[listing]/[kind]/[id]/page.tsx')
$remove = @('src/components/crm/AddAsTaskButton.tsx', 'src/components/crm/InterestPill.tsx', 'src/components/crm/LostReasonPicker.tsx', 'src/components/crm/OtherContactsPipeline.tsx', 'src/components/crm/PipelineWithExtras.tsx', 'src/components/crm/StageHistory.tsx', 'src/components/crm/TaskRulesPanel.tsx', 'src/lib/crm/pipeline-actions.ts', 'src/lib/crm/pipeline-server.ts', 'src/lib/crm/pipeline-source.test.ts', 'src/lib/crm/pipeline.test.ts', 'src/lib/crm/pipeline.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM D code rolled back. The database changes are separate (see database\rollback.sql).' -ForegroundColor Green