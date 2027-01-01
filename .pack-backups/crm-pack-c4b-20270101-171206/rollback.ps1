$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/app/(authenticated)/account/page.tsx', 'src/app/(authenticated)/account/listings/[id]/information-pack/page.tsx', 'src/lib/crm/recommendations-server.ts', 'src/lib/crm/recommendations.ts')
$remove = @('src/components/crm/ActionsSummary.tsx', 'src/components/listings/documents/GatedDocsNotice.tsx', 'src/lib/crm/dashboard-source.test.ts', 'src/lib/crm/recommendations-links.test.ts', 'src/lib/documents/gating.test.ts', 'src/lib/documents/gating.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM C4B rolled back. There were no database changes.' -ForegroundColor Green