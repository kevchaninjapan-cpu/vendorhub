$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/app/(authenticated)/account/contacts/page.tsx', 'src/app/(authenticated)/account/contacts/[listing]/[kind]/[id]/page.tsx', 'src/app/(authenticated)/account/listings/[id]/viewings/page.tsx', 'src/components/listings/viewings/BookViewings.tsx', 'src/components/listings/documents/ListingDocuments.tsx')
$remove = @('src/components/crm/AttendanceList.tsx', 'src/components/crm/ContactTimeline.tsx', 'src/components/crm/DuplicateSuggestions.tsx', 'src/components/crm/PastViewingsSection.tsx', 'src/lib/crm/activity-actions.ts', 'src/lib/crm/activity-server.ts', 'src/lib/crm/activity-source.test.ts', 'src/lib/crm/activity.test.ts', 'src/lib/crm/activity.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM C2C code rolled back. The database changes are separate (see database\rollback.sql).' -ForegroundColor Green