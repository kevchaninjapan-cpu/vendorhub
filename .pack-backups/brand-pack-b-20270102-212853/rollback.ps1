$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/app/(site)/page.tsx', 'src/components/home/HowItWorks.tsx', 'src/components/home/FeatureBento.tsx', 'src/components/home/SequenceVisual.tsx', 'src/components/help/faqs.ts', 'src/components/pricing/packs.ts', 'src/components/pricing/startingPrice.ts', 'src/components/pricing/savings.test.ts', 'src/components/home/CompareSection.tsx', 'src/components/home/HomePacks.tsx', 'src/app/(site)/pricing/page.tsx', 'src/components/home/homepage-regression.test.ts')
$remove = @('src/components/home/brand-claims.test.ts', 'src/components/home/Pillars.tsx', 'src/lib/brand/gates.ts', 'src/lib/brand/pillars.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'Brand pack B rolled back. There were no database changes.' -ForegroundColor Green