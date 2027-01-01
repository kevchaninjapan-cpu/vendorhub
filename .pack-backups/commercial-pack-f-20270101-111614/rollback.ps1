$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/lib/stripe/server.ts', 'src/lib/listings/actions.ts', 'src/app/(authenticated)/account/billing/page.tsx', 'src/components/listings/wizard/MarketingPlan.tsx')
$remove = @('src/lib/stripe/billing-rules.ts', 'src/lib/stripe/billing-rules.test.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'Commercial pack F rolled back. Run: npx tsc --noEmit' -ForegroundColor Green