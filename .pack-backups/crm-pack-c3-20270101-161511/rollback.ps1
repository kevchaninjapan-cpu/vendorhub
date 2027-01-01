$ErrorActionPreference = 'Stop'
$project = 'C:\Users\kevch\Desktop\ProjectFortuna\vendorhub'
$backup = $PSScriptRoot
$restore = @('src/app/(authenticated)/account/contacts/page.tsx', 'src/app/(authenticated)/account/contacts/[listing]/[kind]/[id]/page.tsx')
$remove = @('src/components/crm/BuyerInterestList.tsx', 'src/components/crm/InterestCard.tsx', 'src/components/crm/InterestOverrideForm.tsx', 'src/lib/crm/interest-actions.ts', 'src/lib/crm/interest-server.ts', 'src/lib/crm/interest-source.test.ts', 'src/lib/crm/interest.test.ts', 'src/lib/crm/interest.ts')
foreach ($f in $restore) {
    $rel = $f.Replace('/', '\')
    Copy-Item -LiteralPath (Join-Path $backup ('files\' + $rel)) -Destination (Join-Path $project $rel) -Force
    Write-Host "Restored $f"
}
foreach ($f in $remove) {
    Remove-Item -LiteralPath (Join-Path $project $f.Replace('/', '\')) -Force -ErrorAction SilentlyContinue
    Write-Host "Removed $f"
}
Write-Host 'CRM C3 code rolled back. The database changes are separate (see database\rollback.sql).' -ForegroundColor Green