$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/components/pricing/packs.ts', 'src/components/home/homepage-regression.test.ts', 'src/components/pricing/SavingsCalculator.tsx', 'src/components/help/faqs.ts', 'src/app/(site)/compare/page.tsx', 'src/components/pricing/PackQuiz.tsx', 'src/app/(site)/pricing/page.tsx', 'src/components/home/HomePacks.tsx', 'src/app/auth/sign-up/page.tsx', 'src/components/pricing/savings.test.ts')
$remove = @('src/components/pricing/firstPayment.ts', 'src/components/pricing/pricing-copy.test.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'Commercial pack A rolled back. Run: npx tsc --noEmit' -ForegroundColor Green