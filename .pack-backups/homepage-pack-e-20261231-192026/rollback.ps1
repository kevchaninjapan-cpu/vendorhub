$ErrorActionPreference = "Stop"
$project = "C:\Users\kevch\Desktop\ProjectFortuna\vendorhub"
$backup  = "C:\Users\kevch\Desktop\ProjectFortuna\vendorhub\.pack-backups\homepage-pack-e-20261231-192026"
$items = @(Get-Content -LiteralPath (Join-Path $backup "manifest.json") -Raw | ConvertFrom-Json)
foreach ($i in $items) {
    $dest = Join-Path $project $i.Dest
    if ($i.Existed) {
        Copy-Item -LiteralPath (Join-Path $backup $i.Dest) -Destination $dest -Force
        Write-Host "Restored $($i.Dest)"
    } elseif (Test-Path -LiteralPath $dest) {
        Remove-Item -LiteralPath $dest -Force
        Write-Host "Removed  $($i.Dest)"
    }
}
Write-Host "Rollback finished." -ForegroundColor Green
