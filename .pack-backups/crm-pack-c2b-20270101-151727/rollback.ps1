$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/app/(authenticated)/account/listings/[id]/information-pack/page.tsx', 'src/components/listings/documents/ReadyToBuyHint.tsx', 'src/components/listings/wizard/steps/Step4Disclosures.tsx', 'src/components/listings/wizard/steps/Step5Review.tsx', 'src/components/listings/documents/ListingDocuments.tsx', 'src/app/buy/ListingCard.tsx')
$remove = @('src/components/listings/documents/BadgeStatus.tsx', 'src/lib/documents/readiness.test.ts', 'src/lib/documents/readiness.ts', 'src/lib/documents/ready-badge-source.test.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM C2B code rolled back. The database changes are separate (see database\rollback.sql).' -ForegroundColor Green