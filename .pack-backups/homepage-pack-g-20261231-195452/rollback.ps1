$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/lib/security/rate-limit.ts', 'src/components/home/HeroAddressSearch.tsx', 'src/components/valuation/ValuationSearch.tsx')
$remove = @('src/lib/valuation/searchCooldown.ts', 'src/lib/valuation/__tests__/searchCooldown.test.ts', 'src/lib/security/__tests__/rate-limit-rules.test.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'Pack G rolled back. Run: npx tsc --noEmit' -ForegroundColor Green