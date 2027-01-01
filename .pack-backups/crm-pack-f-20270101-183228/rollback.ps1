$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/components/account/AccountNav.tsx', 'src/app/api/cron/crm-reminders/route.ts', 'src/components/offers/NegotiationsBoard.tsx', 'src/components/crm/RecommendedActions.tsx')
$remove = @('src/app/(authenticated)/account/sales/page.tsx', 'src/app/(authenticated)/account/sales/[offer]/page.tsx', 'src/components/crm/SaleManager.tsx', 'src/components/crm/SaleMilestonesNotice.tsx', 'src/lib/crm/sale-progress-actions.ts', 'src/lib/crm/sale-progress-server.ts', 'src/lib/crm/sale-progress-source.test.ts', 'src/lib/crm/sale-progress.test.ts', 'src/lib/crm/sale-progress.ts', 'src/lib/crm/sale-reminders.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM F code rolled back. The database changes are separate (see database\rollback.sql).' -ForegroundColor Green