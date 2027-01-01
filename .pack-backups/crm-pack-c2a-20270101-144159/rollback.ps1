$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/lib/documents/actions.ts', 'src/lib/documents/public-read.ts', 'src/components/listings/documents/ListingDocuments.tsx', 'src/components/account/ListingTabs.tsx', 'src/app/(authenticated)/account/listings/[id]/documents/page.tsx', 'src/components/listings/documents/ReadyToBuyHint.tsx')
$remove = @('src/app/(authenticated)/account/listings/[id]/information-pack/page.tsx', 'src/components/listings/documents/DocumentControls.tsx', 'src/components/listings/documents/OwnershipSelect.tsx', 'src/components/listings/documents/PackUploader.tsx', 'src/lib/documents/document-privacy.test.ts', 'src/lib/documents/pack-actions.ts', 'src/lib/documents/register.test.ts', 'src/lib/documents/register.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM C2A code rolled back. The database changes are separate (see database\rollback.sql).' -ForegroundColor Green