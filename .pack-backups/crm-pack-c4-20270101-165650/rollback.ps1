$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/app/(authenticated)/account/contacts/page.tsx')
$remove = @('src/app/(authenticated)/account/actions/page.tsx', 'src/components/crm/RecommendationControls.tsx', 'src/components/crm/RecommendedActions.tsx', 'src/lib/crm/recommendation-actions.ts', 'src/lib/crm/recommendations-server.ts', 'src/lib/crm/recommendations-source.test.ts', 'src/lib/crm/recommendations.test.ts', 'src/lib/crm/recommendations.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM C4 code rolled back. The database changes are separate (see database\rollback.sql).' -ForegroundColor Green