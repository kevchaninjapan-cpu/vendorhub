$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/components/account/AccountNav.tsx', 'src/components/account/AccountShell.tsx', 'src/components/listings/documents/BadgeStatus.tsx', 'src/components/listings/documents/ListingDocuments.tsx', 'src/components/listings/documents/GatedDocsNotice.tsx')
$remove = @('src/components/crm/AccountNavWithCount.tsx', 'src/lib/documents/badge-address-source.test.ts', 'src/lib/documents/badge-rule.test.ts', 'src/lib/documents/badge-rule.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM C4C code rolled back. The database changes are separate (see database\rollback.sql).' -ForegroundColor Green