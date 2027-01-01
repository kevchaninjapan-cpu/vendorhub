$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/components/account/AccountNav.tsx')
$remove = @('src/app/(authenticated)/account/marketing/page.tsx', 'src/app/(authenticated)/account/marketing/export/route.ts', 'src/components/crm/MarketingPerformance.tsx', 'src/lib/crm/attribution-server.ts', 'src/lib/crm/attribution-source.test.ts', 'src/lib/crm/attribution.test.ts', 'src/lib/crm/attribution.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM E code rolled back. The database changes are separate (see database\rollback.sql).' -ForegroundColor Green