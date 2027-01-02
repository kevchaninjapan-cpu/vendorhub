$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/lib/valuation/agentFees.ts', 'src/components/pricing/savings.ts', 'src/components/pricing/savings.test.ts', 'src/components/pricing/packs.ts', 'src/lib/brand/gates.ts', 'src/app/(site)/pricing/page.tsx', 'src/app/(site)/compare/page.tsx', 'src/components/pricing/SavingsCalculator.tsx', 'src/components/home/SequenceVisual.tsx', 'src/components/home/CompareSection.tsx', 'src/components/pricing/PackQuiz.tsx', 'src/components/pricing/quiz.ts', 'src/components/pricing/AddOns.tsx', 'src/app/(site)/page.tsx')
$remove = @('src/components/pricing/brand-pricing.test.ts', 'src/components/pricing/WhatYouPay.tsx', 'src/components/pricing/workedExample.test.ts', 'src/components/pricing/workedExample.ts', 'src/lib/brand/addons.ts', 'src/lib/brand/elite.test.ts', 'src/lib/brand/elite.ts', 'src/lib/valuation/agentFeeExample.test.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'Brand pack C rolled back. There were no database changes.' -ForegroundColor Green